// Módulo Equipe: administradores definem quem entra e o que cada pessoa pode fazer.
// Documento equipe/{e-mail em minúsculas}: { nome, papel }
{
  const { esc } = Util;
  let parar;

  function montar(el) {
    const colecao = Dados.colecao('equipe');
    let pessoas = [];
    const papeis = (atual) => Object.entries(PAPEIS).map(([v, t]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${t}</option>`).join('');
    el.innerHTML = `<div style="max-width:760px;padding-block:24px 48px;display:grid;gap:20px"><h1 class="titulo">Equipe</h1>
      <p class="mudo" style="margin:0">Inclua o e-mail que a pessoa vai usar para entrar. Depois, mande a ela o link deste site.</p>
      <form class="pod-form"><label>Nome<input name="nome" required maxlength="100"></label><label>E-mail<input name="email" type="email" required></label>
        <label>Acesso<select name="papel">${papeis('editor')}</select></label><div style="align-self:end"><button class="principal">Incluir pessoa</button></div></form>
      <p class="erro" role="alert"></p><div id="eq-lista"></div></div>`;
    const form = el.querySelector('form'), erro = el.querySelector('.erro'), lista = el.querySelector('#eq-lista');
    const tentar = async (acao) => { erro.textContent = ''; try { await acao(); } catch (e) { console.error(e); erro.textContent = 'Não foi possível salvar. Tente de novo.'; } };

    parar = colecao.ouvir((p) => {
      pessoas = p.sort((a, b) => a.nome.localeCompare(b.nome));
      lista.innerHTML = pessoas.map((x) => {
        const eu = x.id === Dados.usuario.email;
        return `<div class="eq-item" data-email="${esc(x.id)}"><div><b>${esc(x.nome)}</b><br><span class="mudo">${esc(x.id)}</span></div>
          ${eu ? `<span>${PAPEIS[x.papel]} (você)</span>` : `<select aria-label="Acesso de ${esc(x.nome)}">${papeis(x.papel)}</select><button class="perigo">Remover</button>`}</div>`;
      }).join('');
    }, App.avisar);

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const id = form.elements.email.value.trim().toLowerCase();
      if (pessoas.some((x) => x.id === id)) { erro.textContent = 'Esse e-mail já está na equipe. Mude o acesso na lista abaixo.'; return; }
      const pessoa = { id, nome: form.elements.nome.value.trim(), papel: form.elements.papel.value };
      form.reset(); // limpa antes de o servidor responder, para não apagar a próxima pessoa já digitada
      tentar(() => colecao.salvar(pessoa));
    });
    const pessoa = (ev) => pessoas.find((x) => x.id === ev.target.closest('.eq-item').dataset.email);
    lista.addEventListener('change', (ev) => tentar(() => colecao.salvar({ id: pessoa(ev).id, nome: pessoa(ev).nome, papel: ev.target.value })));
    lista.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.certeza) tentar(() => colecao.excluir(pessoa(ev).id));
      else { b.dataset.certeza = '1'; b.textContent = 'Remover mesmo?'; }
    });
  }

  App.registrar({ id: 'equipe', nome: 'Equipe', acesso: 'admin', montar, desmontar: () => parar?.() });
}
