"""Robô do clipping: lê os feeds dos veículos e o GDELT, filtra pelos termos e atualiza dados/clipping.json.

Termos e veículos ficam em modulos/clipping/config.json. Guarda só título, link, veículo e data.
Uso: python3 robo/clipping.py [dias]   (sem "dias", busca desde a última execução)
"""
import html, json, re, sys, time, unicodedata
import urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'dados' / 'clipping.json'
CONFIG = json.loads((RAIZ / 'modulos/clipping/config.json').read_text('utf-8'))
AGENTE = 'Mozilla/5.0 (compatible; ClippingBBAsset/1.0; +https://github.com/bbassetm-hub/sistemacomunicacao)'
MAX_PAGINAS, MAX_NOTICIAS = 40, 3000
BRASILIA = timezone(timedelta(hours=-3))


def normalizar(texto):
    texto = unicodedata.normalize('NFKD', html.unescape(re.sub(r'<[^>]+>', ' ', texto or '')))
    return re.sub(r'\s+', ' ', ''.join(c for c in texto if not unicodedata.combining(c))).lower()


PADROES = [(t, re.compile(r'(?<!\w)' + re.escape(normalizar(t)) + r'(?!\w)')) for t in CONFIG['termos']]


def termos_em(texto):
    texto = normalizar(texto)
    return [t for t, padrao in PADROES if padrao.search(texto)]


def data_de(texto):
    texto = (texto or '').strip()
    try:
        d = parsedate_to_datetime(texto)
    except (ValueError, TypeError):
        try:
            d = datetime.fromisoformat(texto.replace('Z', '+00:00'))
        except ValueError:
            return None
        if d.tzinfo is None:
            d = d.replace(tzinfo=BRASILIA)
    return (d if d.tzinfo else d.replace(tzinfo=timezone.utc)).astimezone(timezone.utc)


def baixar(url, espera=30):
    pedido = urllib.request.Request(url, headers={'User-Agent': AGENTE})
    with urllib.request.urlopen(pedido, timeout=espera) as r:
        return r.read(15_000_000)


def noticia(titulo, link, veiculo, data, termos):
    if not titulo or not link.startswith(('http://', 'https://')):
        return None
    return {'titulo': titulo[:300], 'link': link, 'veiculo': veiculo, 'data': data.strftime('%Y-%m-%dT%H:%M:%SZ'), 'termos': termos}


def ler_feed(xml, veiculo):
    """Devolve (data mais antiga, notícias com algum termo)."""
    datas, achadas = [], []
    for item in ET.fromstring(xml.lstrip()).iter('item'):
        campo = lambda nome: ' '.join((e.text or '') for e in item if e.tag.split('}')[-1] == nome)
        data = data_de(campo('pubDate') or campo('date'))
        if not data:
            continue
        datas.append(data)
        termos = termos_em(' . '.join(campo(c) for c in ('title', 'description', 'encoded', 'category')))
        if termos:
            titulo = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', campo('title')))).strip()
            achadas.append(noticia(titulo, campo('link').strip(), veiculo, data, termos))
    return min(datas, default=None), [n for n in achadas if n]


def ler_fonte(fonte, desde):
    achadas, anterior = [], None
    for pagina in range(1, (MAX_PAGINAS if fonte.get('paginas') else 1) + 1):
        try:
            xml = baixar(fonte['url'] + (f'?paged={pagina}' if pagina > 1 else ''))
            antiga, novas = ler_feed(xml, fonte['nome'])
        except Exception:
            if pagina == 1:
                raise
            break
        achadas += novas
        if not antiga or antiga < desde or antiga == anterior:
            break
        anterior = antiga
        time.sleep(0.5)
    return achadas


def ler_gdelt(desde):
    """Base aberta gdeltproject.org: procura no texto das matérias, inclusive de veículos sem feed na lista."""
    dias = min(90, max(1, (datetime.now(timezone.utc) - desde).days + 1))
    consulta = urllib.parse.urlencode({'query': '("BB Asset" OR "BB DTVM" OR "BB Gestao de Recursos") sourcelang:portuguese',
                                       'mode': 'artlist', 'format': 'json', 'timespan': f'{dias}d', 'maxrecords': 100, 'sort': 'datedesc'})
    url = 'https://api.gdeltproject.org/api/v2/doc/doc?' + consulta
    for espera in (10, 30, 0):  # o GDELT limita a frequência e às vezes recusa a primeira chamada
        try:
            resposta = baixar(url, 60)
            break
        except OSError:
            if not espera:
                raise
            time.sleep(espera)
    artigos = json.loads(resposta, strict=False).get('articles', [])
    achadas = []
    for a in artigos:
        data = datetime.strptime(a['seendate'], '%Y%m%dT%H%M%SZ').replace(tzinfo=timezone.utc)
        titulo = re.sub(r'\s+([,.:;!?%)])', r'\1', re.sub(r'\s+', ' ', a['title'])).strip()
        achadas.append(noticia(titulo, a['url'], a['domain'].removeprefix('www.'), data, termos_em(a['title']) or ['BB Asset']))
    return [n for n in achadas if n]


def chave_link(link):
    u = urllib.parse.urlsplit(link)
    return u.netloc.removeprefix('www.') + u.path.rstrip('/')


def juntar(atuais, novas):
    """Sem repetição por link nem por título igual no mesmo dia e site."""
    vistos, lista = set(), []
    for n in [*atuais, *novas]:
        site = urllib.parse.urlsplit(n['link']).netloc.removeprefix('www.')
        chaves = {chave_link(n['link']), (site, normalizar(n['titulo']), n['data'][:10])}
        if not chaves & vistos:
            lista.append(n)
        vistos |= chaves
    return sorted(lista, key=lambda n: n['data'], reverse=True)[:MAX_NOTICIAS]


def main():
    agora = datetime.now(timezone.utc)
    base = json.loads(SAIDA.read_text('utf-8')) if SAIDA.exists() else {'noticias': []}
    if len(sys.argv) > 1:
        desde = agora - timedelta(days=int(sys.argv[1]))
    else:
        ultima = data_de(base.get('verificado')) or agora - timedelta(days=2)
        desde = ultima - timedelta(hours=6)  # folga para matérias que entram atrasadas no feed

    tarefas = [(f['nome'], ler_fonte, f) for f in CONFIG['fontes']]
    novas, falhas = [], []
    with ThreadPoolExecutor(8) as fila:
        futuros = [(nome, fila.submit(f, fonte, desde)) for nome, f, fonte in tarefas] + [('GDELT', fila.submit(ler_gdelt, desde))]
        for nome, futuro in futuros:
            try:
                achadas = futuro.result()
                novas += achadas
                print(f'{nome}: {len(achadas)}')
            except Exception as e:
                falhas.append(nome)
                print(f'{nome}: FALHOU ({type(e).__name__}: {e})')
    if len(falhas) == len(futuros):
        sys.exit('Nenhuma fonte respondeu; o clipping não foi alterado.')

    antes = len(base['noticias'])
    noticias = juntar(base['noticias'], novas)
    SAIDA.parent.mkdir(exist_ok=True)
    SAIDA.write_text(json.dumps({'verificado': agora.strftime('%Y-%m-%dT%H:%M:%SZ'), 'falhas': falhas, 'noticias': noticias}, ensure_ascii=False, indent=1) + '\n', 'utf-8')
    print(f'Total: {len(noticias)} ({len(noticias) - antes} novas)')


if __name__ == '__main__':
    main()
