// Registro de módulos e navegação.
// App.registrar({ id, nome, montar(elemento), desmontar?, acesso? })
//   acesso: ausente = público; 'equipe' = exige login; 'admin' = só administradores (some do menu dos demais).
const App = {
  modulos: [], aberto: null, chave: null,
  registrar: (m) => App.modulos.push(m),

  avisar(texto) {
    const el = document.getElementById('aviso');
    el.textContent = texto || '';
    el.hidden = !texto;
  },

  async iniciar() {
    window.addEventListener('hashchange', App.abrir);
    document.getElementById('conteudo').innerHTML = '<p>Carregando…</p>';
    try { await Dados.iniciar(App.abrir); } catch (e) {
      console.error(e);
      App.avisar('Não foi possível conectar ao login. Verifique a internet ou se a rede bloqueia o Firebase, e recarregue.');
      App.abrir();
    }
  },

  abrir() {
    const ehAdmin = Dados.papel === 'admin';
    const lista = App.modulos.filter((m) => m.acesso !== 'admin' || ehAdmin);
    const atual = lista.find((m) => '#' + m.id === location.hash) || lista[0];
    const bloqueado = Dados.modo === 'firebase' && atual.acesso && !Dados.papel;
    // Só remonta se mudou o módulo, a pessoa ou a permissão.
    const chave = JSON.stringify([atual.id, bloqueado, Dados.papel, Dados.usuario]);
    if (chave === App.chave) return;
    App.chave = chave;

    App.aberto?.desmontar?.();
    App.aberto = bloqueado ? null : atual;
    App.avisar(Dados.modo === 'local' && atual.acesso ? 'Modo de teste: os dados ficam só neste navegador e ninguém mais os vê.' : '');
    document.getElementById('menu').innerHTML = lista
      .map((m) => `<a href="#${m.id}" ${m === atual ? 'aria-current="page"' : ''}>${Util.esc(m.nome)}</a>`).join('');
    const conta = document.getElementById('conta');
    conta.innerHTML = Dados.usuario ? `<span>${Util.esc(Dados.usuario.email)}</span><button>Sair</button>` : '';
    conta.querySelector('button')?.addEventListener('click', () => Dados.fb.signOut(Dados.auth));
    const conteudo = document.getElementById('conteudo');
    conteudo.innerHTML = '';
    if (bloqueado && !Dados.auth) return;
    (bloqueado ? Entrada : atual).montar(conteudo);
  },
};
