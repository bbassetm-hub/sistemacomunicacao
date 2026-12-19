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

def novo(p, assunto, nome, data='', hora='', podcast='mercado-delas', cargo=''):
    p.click('#pod-novo')
    p.select_option('[name=podcast]', podcast)
    p.fill('[name=assunto]', assunto)
    p.fill('[name=nome]', nome)
    p.fill('[name=cargo]', cargo)
    p.fill('[name=data]', data)
    p.fill('[name=hora]', hora)
    p.click('form .principal')

with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome')
    ctx = nav.new_context(viewport={'width': 1280, 'height': 860}, locale='pt-BR')
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    p = ctx.new_page()
    erros = []
    p.on('pageerror', lambda e: erros.append(str(e)))
    p.route('**/firebase-config.js', lambda r: r.fulfill(body='const FIREBASE = null;', content_type='text/javascript'))
    p.goto((RAIZ / 'index.html').as_uri() + '#podcasts', wait_until='domcontentloaded')

    novo(p, 'Exemplo: renda fixa', 'Convidada Teste', dia(10), '14:00', cargo='Cargo, Empresa')
    novo(p, 'Exemplo: <img src=x onerror=alert(1)>', 'Fulano & Cia', dia(22), '10:00', 'investir-a-fundo')
    novo(p, 'Exemplo sem data', '')
    assert p.locator('.pod-ficha').count() == 2
    assert p.locator('.pod-item').count() == 3
    assert p.locator('main img').count() == 0, 'texto digitado virou HTML'

    # Conflito de horário: avisa na primeira vez, aceita na segunda
    novo(p, 'Exemplo em conflito', 'Outro', dia(10), '14:00', 'investir-a-fundo')
    assert 'Já existe' in p.inner_text('.erro')
    if saida: p.screenshot(path=saida / 'form.png')
    p.click('form .principal')
    assert p.locator('.pod-ficha').count() == 3

    p.click('[data-filtro=mercado-delas]')
    assert p.locator('.pod-ficha').count() == 1
    p.click('[data-filtro=""]')

    p.click('#pod-copiar')
    p.wait_for_function("document.querySelector('#pod-copiar').textContent === 'Agenda copiada'")
    assert 'Exemplo sem data' in p.evaluate('navigator.clipboard.readText()')

    # Editar e excluir
    p.click('.pod-item:has-text("Exemplo em conflito")')
    p.fill('[name=assunto]', 'Exemplo editado')
    p.click('[data-mais]')
    p.locator('[name=nome]').last.fill('Segunda pessoa')
    p.fill('[name=hora]', '16:00')
    p.click('form .principal')
    assert 'Outro, Segunda pessoa' in p.inner_text('.pod-lateral')
    if saida: p.screenshot(path=saida / 'desk.png')
    p.click('.pod-item:has-text("Exemplo editado")')
    p.click('[data-excluir]'); p.click('[data-excluir]')
    assert p.locator('.pod-ficha').count() == 2
    p.reload(wait_until='domcontentloaded')
    assert p.locator('.pod-ficha').count() == 2, 'os dados não sobreviveram ao recarregar'

    # Quem só visualiza: nenhum controle de edição
    p.evaluate("Object.defineProperty(Dados,'podeEditar',{value:false}); App.chave=null; App.abrir()")
    assert p.locator('#pod-novo, [data-dia]').count() == 0
    p.click('.pod-ficha >> nth=0')
    assert p.locator('dialog form').count() == 0 and 'Convidada Teste, Cargo, Empresa' in p.inner_text('dialog')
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
