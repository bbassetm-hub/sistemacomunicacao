// Registro de módulos e navegação. Cada módulo chama App.registrar({ id, nome, montar(elemento) }).
const App = {
  modulos: [],
  registrar: (m) => App.modulos.push(m),

  avisar(texto) {
    const el = document.getElementById('aviso');
    el.textContent = texto || '';
    el.hidden = !texto;
  },

  async iniciar() {
    const conteudo = document.getElementById('conteudo');
    conteudo.innerHTML = '<p>Carregando…</p>';
    try { await Dados.iniciar(); } catch (e) { conteudo.innerHTML = ''; App.avisar(e.message); return; }
    if (Dados.modo === 'local') App.avisar('Modo de teste: os dados ficam só neste navegador e ninguém mais os vê.');
    window.addEventListener('hashchange', App.abrir);
    App.abrir();
  },

  abrir() {
    const atual = App.modulos.find((m) => '#' + m.id === location.hash) || App.modulos[0];
    if (atual === App.aberto) return;
    App.aberto?.desmontar?.();
    App.aberto = atual;
    document.getElementById('menu').innerHTML = App.modulos
      .map((m) => `<a href="#${m.id}" ${m === atual ? 'aria-current="page"' : ''}>${Util.esc(m.nome)}</a>`).join('');
    const conteudo = document.getElementById('conteudo');
    conteudo.innerHTML = '';
    atual.montar(conteudo);
  },
};
