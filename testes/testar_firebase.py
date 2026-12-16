"""Teste de login, permissões e clipping com o emulador do Firebase (nada vai para o projeto real).
Uso: npx firebase-tools emulators:exec --project demo-teste "python3 testes/testar_firebase.py [pasta para imagens]" """
import functools, http.server, json, sys, threading, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
saida = Path(sys.argv[1]) if len(sys.argv) > 1 else None

class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('localhost', 0), functools.partial(Mudo, directory=str(RAIZ)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://localhost:{srv.server_port}/index.html'

def api(url, corpo=None, metodo='POST'):
    r = urllib.request.Request(url, json.dumps(corpo).encode() if corpo is not None else None, {'Authorization': 'Bearer owner', 'Content-Type': 'application/json'}, method=metodo)
    return json.load(urllib.request.urlopen(r))

DOCS = 'http://127.0.0.1:8080/v1/projects/demo-teste/databases/(default)/documents'
AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-teste/accounts'
def conta(email, verificado=True):
    api(AUTH, {'email': email, 'password': 'senha-teste', 'emailVerified': verificado})
def ficha(email, papel):
    api(f'{DOCS}/equipe/{email}', {'fields': {'nome': {'stringValue': papel}, 'papel': {'stringValue': papel}}}, 'PATCH')

for n in ('admin', 'editor', 'leitor', 'estranho'): conta(f'{n}@teste.com')
conta('falso@teste.com', False)
ficha('admin@teste.com', 'admin'); ficha('falso@teste.com', 'admin')

with sync_playwright() as pw:
    nav = pw.chromium.launch(channel='chrome')
    def abrir(email=None, hash='#podcasts'):
        p = nav.new_context(viewport={'width': 1280, 'height': 860}, locale='pt-BR').new_page()
        p.set_default_timeout(15000)
        p.add_init_script("window.FIREBASE_TESTE={apiKey:'x',projectId:'demo-teste',authDomain:'x',emulador:true}")
        p.goto(URL + hash, wait_until='domcontentloaded')
        if email:
            p.fill('[name=email]', email); p.fill('[name=senha]', 'senha-teste'); p.click('form .principal')
        return p
    def direto(p, codigo):
        """Tenta gravar sem passar pela tela, como faria alguém mal-intencionado."""
        return p.evaluate("async c=>{const f=Dados.fb,b=Dados.banco,eu=Dados.usuario.email,s={alteradoPor:eu,alteradoEm:1};try{await eval('('+c+')')(f,b,s,eu);return 'ok'}catch(e){return e.code}}", codigo)
    NEG = 'permission-denied'
    ler = "(f,b)=>f.getDocs(f.collection(b,'podcast-episodios'))"
    ep = "(f,b,s)=>f.setDoc(f.doc(b,'podcast-episodios','x1'),{assunto:'a',convidados:[],...s})"
    promover = "(f,b,s,eu)=>f.setDoc(f.doc(b,'equipe',eu),{nome:'x',papel:'admin',...s})"

    # Visitante: clipping sem login, agenda bloqueada
    v = abrir(hash='#clipping'); v.wait_for_selector('.cl-dia li')
    if saida: v.screenshot(path=saida / 'clipping.png')
    v.click('#menu a[href="#podcasts"]'); v.wait_for_selector('.entrada form')
    assert v.locator('#menu a').count() == 2
    if saida: v.screenshot(path=saida / 'entrar.png')

    # Conta própria fora da equipe: não lê nem se promove
    e = abrir('estranho@teste.com'); e.wait_for_selector('text=Acesso pendente')
    assert [direto(e, c) for c in (ler, ep, promover)] == [NEG] * 3
    # E-mail cadastrado como admin, mas não confirmado: não entra
    f = abrir('falso@teste.com'); f.wait_for_selector('text=Confirme seu e-mail')
    assert direto(f, ler) == NEG
    # Primeiro acesso pede confirmação
    n = abrir(); n.fill('[name=email]', 'novo@teste.com'); n.fill('[name=senha]', 'senha-teste'); n.click('[data-criar]')
    n.wait_for_selector('text=Confirme seu e-mail')

    # Administrador inclui pessoas
    a = abrir('admin@teste.com'); a.wait_for_selector('#pod-novo')
    a.click('#menu a[href="#equipe"]')
    for nome, papel in (('Editor', 'editor'), ('Leitor', 'leitor'), ('Estranho', 'editor')):
        a.fill('[name=nome]', nome); a.fill('[name=email]', f'{nome}@Teste.com'); a.select_option('[name=papel]', papel); a.click('form .principal')
        a.wait_for_selector(f'[data-email="{nome.lower()}@teste.com"]')
    if saida: a.screenshot(path=saida / 'equipe.png')
    assert direto(a, "(f,b,s,eu)=>f.deleteDoc(f.doc(b,'equipe',eu))") == NEG
    e.wait_for_selector('#pod-novo')  # liberado ao vivo
    a.click('[data-email="estranho@teste.com"] button'); a.click('[data-email="estranho@teste.com"] button')
    e.wait_for_selector('text=Acesso pendente')  # e bloqueado ao vivo

    # Editor cria, leitor vê ao vivo e não altera
    ed = abrir('editor@teste.com'); ed.wait_for_selector('#pod-novo')
    l = abrir('leitor@teste.com'); l.wait_for_selector('.pod-grade')
    ed.click('#pod-novo'); ed.fill('[name=assunto]', 'Episódio compartilhado'); ed.fill('[name=nome]', 'Convidada'); ed.click('form .principal')
    l.wait_for_selector('.pod-item:has-text("Episódio compartilhado")')
    assert l.locator('#pod-novo').count() == 0
    assert [direto(l, c) for c in (ep, promover)] == [NEG] * 2
    assert direto(ed, promover) == NEG and direto(ed, ep) == 'ok'
    assert direto(ed, "(f,b,s)=>f.setDoc(f.doc(b,'podcast-episodios','x2'),{assunto:'a',convidados:[],alteradoPor:'outra@pessoa.com',alteradoEm:1})") == NEG
    ed.click('.pod-item:has-text("Episódio compartilhado")')
    assert 'Última alteração: editor@teste.com' in ed.inner_text('dialog')
    ed.click('[data-excluir]'); ed.click('[data-excluir]')
    l.wait_for_selector('.pod-item:has-text("Episódio compartilhado")', state='detached')

    ed.click('#conta button'); ed.wait_for_selector('.entrada form')
    v.set_viewport_size({'width': 360, 'height': 800}); v.goto(URL + '#clipping'); v.wait_for_selector('.cl-dia li')
    assert v.evaluate('document.documentElement.scrollWidth') <= 360
    nav.close()
print('Todos os testes passaram.')
