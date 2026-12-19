"""Teste da agenda no modo local, sem Firebase. Requer: pip install playwright e o Google Chrome.
Uso: python3 testes/testar.py [pasta para salvar as imagens]"""
import sys
from datetime import date
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
saida = Path(sys.argv[1]) if len(sys.argv) > 1 else None
hoje = date.today()
dia = lambda d: hoje.replace(day=d).isoformat()

def novo(p, assunto, nome='', data='', hora='', plataforma='mercado-delas', formato='', cargo='', pub='', hpub='', resp=''):
    p.click('#pg-novo')
    p.select_option('[name=plataforma]', plataforma)
    if formato: p.select_option('[name=formato]', formato)
    p.fill('[name=assunto]', assunto)
    p.fill('[name=nome]', nome)
    p.fill('[name=cargo]', cargo)
    p.fill('[name=data]', data)
    p.fill('[name=hora]', hora)
    p.fill('[name=publicacao]', pub)
    p.fill('[name=horaPub]', hpub)
    p.fill('[name=responsavel]', resp)
    p.click('form .principal')

with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': 1280, 'height': 860}, locale='pt-BR')
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    p = ctx.new_page()
    erros = []
    p.on('pageerror', lambda e: erros.append(str(e)))
    p.route('**/firebase-config.js', lambda r: r.fulfill(body='const FIREBASE = null;', content_type='text/javascript'))
    # Item salvo no formato antigo da agenda de podcasts, para conferir que continua aparecendo
    p.add_init_script(f"""if(!localStorage.getItem('migrado')){{localStorage.setItem('migrado','1');
      localStorage.setItem('comunicacao:podcast-episodios', JSON.stringify([{{id:'antigo',podcast:'investir-a-fundo',status:'confirmado',assunto:'Episódio antigo',convidados:[{{nome:'Pessoa Antiga',cargo:''}}],data:'{dia(5)}',hora:'09:00',local:'',publicacao:'',obs:''}}]))}}""")
    p.goto((RAIZ / 'index.html').as_uri() + '#podcasts', wait_until='domcontentloaded')
    assert p.inner_text('#menu a[aria-current]') == 'Programação'
    assert p.locator('#menu >> text=Podcasts').count() == 0
    p.click('[data-visao=mes]')
    assert p.locator('.pg-ficha:has-text("Episódio antigo")').count() == 1, 'item antigo sumiu'

    # Tipo de conteúdo muda conforme a plataforma
    p.click('#pg-novo'); p.select_option('[name=plataforma]', 'instagram')
    assert 'Reels' in p.inner_text('[name=formato]') and 'Episódio' not in p.inner_text('[name=formato]')
    assert p.inner_text('[data-etapa]') == 'Data da produção'
    p.select_option('[name=plataforma]', 'linkedin'); assert 'Artigo' in p.inner_text('[name=formato]')
    p.click('[data-fechar]')

    novo(p, 'Exemplo: renda fixa', 'Convidada Teste', dia(10), '14:00', cargo='Cargo, Empresa', pub=dia(17), hpub='18:00', resp='Gabriel')
    novo(p, 'Exemplo: <img src=x onerror=alert(1)>', 'Fulano & Cia', dia(22), '10:00', 'investir-a-fundo', 'corte')
    novo(p, 'Exemplo de Reels', plataforma='instagram', formato='reels', pub=dia(12), hpub='12:00')
    novo(p, 'Exemplo sem data', plataforma='linkedin', formato='artigo')
    assert p.locator('.pg-ficha').count() == 5   # renda fixa aparece duas vezes: gravação e publicação
    assert p.locator('.pg-ficha.publicacao').count() == 2
    assert p.locator('.pg-sem-data .pg-item').count() == 1
    assert 'IG · Reels' in p.inner_text('.pg-grade')
    assert p.locator('main img').count() == 0, 'texto digitado virou HTML'

    # Publicação antes da gravação é recusada
    novo(p, 'Exemplo errado', data=dia(20), pub=dia(19))
    assert 'antes da gravação' in p.inner_text('.erro'); p.click('[data-fechar]')

    # Conflito de horário: avisa na primeira vez, aceita na segunda
    novo(p, 'Exemplo em conflito', 'Outro', dia(10), '14:00', 'investir-a-fundo')
    assert 'Já existe' in p.inner_text('.erro')
    if saida: p.screenshot(path=saida / 'form.png')
    p.click('form .principal')
    assert p.locator('.pg-ficha').count() == 6

    p.click('[data-filtro=instagram]')
    assert p.locator('.pg-ficha').count() == 1
    p.click('[data-filtro=""]')
    if saida: p.screenshot(path=saida / 'mes.png', full_page=True)

    # Semana: mostra detalhes e navega
    p.click('[data-passo="0"]')
    p.click('[data-visao=semana]')
    sem = p.inner_text('#pg-calendario')
    p.click('[data-passo="-1"]'); p.click('[data-passo="1"]')
    assert p.inner_text('#pg-calendario') == sem
    assert p.locator('.pg-coluna').count() == 7
    # Vai para a semana do dia 10 e confere os detalhes do cartão
    alvo = hoje.replace(day=10).isoformat()
    p.evaluate(f"""()=>{{for(let i=0;i<10;i++){{ if(document.querySelector('[data-dia="{alvo}"]')) return;
      document.querySelector('[data-passo="{1 if hoje.day < 10 else -1}"]').click(); }} }}""")
    cartao = p.locator('.pg-cartao:has-text("Exemplo: renda fixa")').inner_text()
    assert '14:00 · Gravação' in cartao and 'Com Convidada Teste' in cartao and 'Responsável: Gabriel' in cartao and 'Podcast Mercado Delas' in cartao, cartao
    if saida: p.screenshot(path=saida / 'semana.png', full_page=True)
    p.reload(wait_until='domcontentloaded')
    assert p.locator('.pg-semana').count() == 1, 'a visão escolhida não ficou guardada'

    p.click('#pg-copiar')
    p.wait_for_function("document.querySelector('#pg-copiar').textContent === 'Programação copiada'")
    texto = p.evaluate('navigator.clipboard.readText()')
    assert texto.startswith('Programação da Comunicação BB Asset: semana de') and 'Responsável: Gabriel' in texto, texto

    # Editar e excluir
    p.click('[data-visao=mes]'); p.click('[data-passo="0"]')
    p.click('.pg-ficha:has-text("Exemplo em conflito")')
    p.fill('[name=assunto]', 'Exemplo editado')
    p.click('[data-mais]')
    p.locator('[name=nome]').last.fill('Segunda pessoa')
    p.fill('[name=hora]', '16:00')
    p.click('form .principal')
    p.click('.pg-ficha:has-text("Exemplo editado")')
    assert p.input_value('[name=nome] >> nth=1') == 'Segunda pessoa'
    p.click('[data-excluir]'); p.click('[data-excluir]')
    assert p.locator('.pg-ficha').count() == 5
    p.reload(wait_until='domcontentloaded')
    assert p.locator('.pg-ficha').count() == 5, 'os dados não sobreviveram ao recarregar'

    # Item antigo, ao ser editado, passa ao formato novo
    p.click('.pg-ficha:has-text("Episódio antigo")')
    assert p.input_value('[name=plataforma]') == 'investir-a-fundo'
    p.click('form .principal')
    salvo = p.evaluate("JSON.parse(localStorage.getItem('comunicacao:podcast-episodios')).find(x=>x.id==='antigo')")
    assert salvo['plataforma'] == 'investir-a-fundo' and salvo['formato'] == 'episodio' and 'podcast' not in salvo

    # Quem só visualiza: nenhum controle de edição
    p.evaluate("Object.defineProperty(Dados,'podeEditar',{value:false}); App.chave=null; App.abrir()")
    assert p.locator('#pg-novo, [data-dia]').count() == 0
    p.click('.pg-ficha:has-text("renda fixa") >> nth=0')
    assert p.locator('dialog form').count() == 0 and 'Convidada Teste, Cargo, Empresa' in p.inner_text('dialog') and 'Gabriel' in p.inner_text('dialog')
    p.click('[data-fechar]')

    # Sistema: versões em ordem, sem repetir, e lista na tela
    vs = p.evaluate('VERSOES')
    import re
    nums = [tuple(map(int, v['versao'].split('.'))) for v in vs]
    assert all(re.fullmatch(r'\d+\.\d+\.\d+', v['versao']) and re.fullmatch(r'\d{4}-\d{2}-\d{2}', v['data']) for v in vs)
    assert nums == sorted(set(nums), reverse=True), 'versões fora de ordem ou repetidas'
    assert all(v['tipo'] in ('grande', 'melhoria', 'correcao') and v['itens'] for v in vs)
    assert vs[0]['versao'] in p.inner_text('#rodape')
    p.click('#menu >> text=Sistema'); p.wait_for_selector('.si-versao')
    assert p.locator('.si-versao').count() == len(vs)
    assert 'Versão atual: ' + vs[0]['versao'] in p.inner_text('main')
    if saida: p.screenshot(path=saida / 'sistema.png', full_page=True)

    p.set_viewport_size({'width': 360, 'height': 800})
    assert p.evaluate('document.documentElement.scrollWidth') <= 360
    if saida:
        p.emulate_media(color_scheme='dark'); p.screenshot(path=saida / 'cel.png')
    assert not erros, erros
    nav.close()
print('Todos os testes passaram.')
