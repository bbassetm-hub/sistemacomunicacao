// Módulo Podcasts: calendário de gravações, convidados e status dos episódios.
//
// Episódio: { id, podcast, assunto, convidados: [{ nome, cargo }], data, hora, local, publicacao, status, obs }
// data vazia = episódio ainda sem data marcada.
{
  const { esc } = Util;
  const agora = new Date();
  const estado = { ano: agora.getFullYear(), mes: agora.getMonth(), filtro: '', episodios: [], pronto: false };
  let raiz, dialogo, colecao, parar;

  const programa = (e) => PODCASTS[e.podcast] || { nome: 'Outro podcast', cor: '#555' };
  const status = (e) => STATUS_EPISODIO[e.status] || 'Sem status';
  const nomes = (e) => (e.convidados || []).map((c) => c.nome).join(', ') || 'Convidado a definir';
  const porData = (a, b) => ((a.data || '') + (a.hora || '')).localeCompare((b.data || '') + (b.hora || ''));
  const visiveis = () => estado.episodios.filter((e) => !estado.filtro || e.podcast === estado.filtro).sort(porData);

  function montar(el) {
    raiz = el;
    raiz.innerHTML = `
      <div class="pod-topo">
        <h1 id="pod-mes"></h1>
        <div class="pod-acoes">
          <button data-mes="-1" aria-label="Mês anterior">←</button>
          <button data-mes="0">Hoje</button>
          <button data-mes="1" aria-label="Próximo mês">→</button>
          <button id="pod-copiar">Copiar agenda</button>
          ${Dados.podeEditar ? '<button id="pod-novo" class="principal">Novo episódio</button>' : ''}
        </div>
      </div>
      <div class="pod-filtros" role="group" aria-label="Filtrar por podcast"></div>
      <div class="pod-corpo"><div id="pod-calendario"></div><div class="pod-lateral"></div></div>
      <dialog id="pod-dialogo" aria-labelledby="pod-titulo"></dialog>`;
    dialogo = raiz.querySelector('dialog');
    raiz.addEventListener('click', aoClicar);
    colecao = Dados.colecao('podcast-episodios');
    parar = colecao.ouvir((lista, confirmado) => {
      estado.episodios = lista;
      if (confirmado) { estado.pronto = true; if (Dados.modo === 'firebase') App.avisar(''); }
      desenhar();
    }, App.avisar);
    desenhar();
  }

  function desenhar() {
    const { ano, mes } = estado;
    raiz.querySelector('#pod-mes').textContent = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    raiz.querySelector('.pod-filtros').innerHTML =
      [['', { nome: 'Todos' }], ...Object.entries(PODCASTS)].map(([id, p]) =>
        `<button data-filtro="${esc(id)}" aria-pressed="${estado.filtro === id}">${p.cor ? `<i style="--cor:${p.cor}"></i>` : ''}${esc(p.nome)}</button>`).join('');

    const lista = visiveis();
    const hoje = Util.iso(new Date());
    const inicio = new Date(ano, mes, 1).getDay();
    const semanas = Math.ceil((inicio + new Date(ano, mes + 1, 0).getDate()) / 7);
    const celula = (i) => {
      const d = new Date(ano, mes, 1 - inicio + i), iso = Util.iso(d);
      const dia = Dados.podeEditar
        ? `<button class="pod-dia" data-dia="${iso}" aria-label="Novo episódio em ${Util.dataLonga(iso)}">${d.getDate()}</button>`
        : `<span class="pod-dia">${d.getDate()}</span>`;
      return `<td class="${d.getMonth() !== mes ? 'fora' : ''} ${iso === hoje ? 'hoje' : ''}">${dia}${lista.filter((e) => e.data === iso).map(ficha).join('')}</td>`;
    };
    raiz.querySelector('#pod-calendario').innerHTML = `<table class="pod-grade"><thead><tr>${
      ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${
      Array.from({ length: semanas }, (_, s) => `<tr>${Array.from({ length: 7 }, (_, d) => celula(s * 7 + d)).join('')}</tr>`).join('')}</tbody></table>`;

    const prefixo = Util.iso(new Date(ano, mes, 1)).slice(0, 7);
    const doMes = lista.filter((e) => e.data?.startsWith(prefixo));
    const semData = lista.filter((e) => !e.data);
    const vazio = estado.pronto ? 'Nenhuma gravação neste mês.' : 'Carregando…';
    raiz.querySelector('.pod-lateral').innerHTML = `
      <section><h2>Gravações do mês</h2>${doMes.map(item).join('') || `<p class="pod-vazio">${vazio}</p>`}</section>
      ${semData.length ? `<section><h2>Sem data marcada</h2>${semData.map(item).join('')}</section>` : ''}`;
  }

  const ficha = (e) => `<button class="pod-ficha ${e.status === 'cancelado' ? 'cancelado' : ''}" style="--cor:${programa(e).cor}" data-ep="${esc(e.id)}"
    aria-label="${esc(`${programa(e).nome}: ${nomes(e)}, ${e.assunto}`)}"><span>${esc(e.hora)} ${esc(nomes(e))}</span><span>${esc(e.assunto)}</span></button>`;

  const item = (e) => `<button class="pod-item" style="--cor:${programa(e).cor}" data-ep="${esc(e.id)}">
    <span class="prog">${esc(programa(e).nome)}</span><b>${esc(e.assunto)}</b><span>${esc(nomes(e))}</span>
    <span>${e.data ? esc(Util.dataCurta(e.data) + (e.hora ? ', ' + e.hora : '')) + ' · ' : ''}${esc(status(e))}</span></button>`;

  function aoClicar(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.mes) {
      const passo = Number(b.dataset.mes), d = passo ? new Date(estado.ano, estado.mes + passo, 1) : new Date();
      estado.ano = d.getFullYear(); estado.mes = d.getMonth(); desenhar();
    } else if (b.dataset.filtro !== undefined) {
      estado.filtro = b.dataset.filtro; desenhar();
      raiz.querySelector(`[data-filtro="${estado.filtro}"]`).focus();
    } else if (b.dataset.dia) formulario({ data: b.dataset.dia });
    else if (b.id === 'pod-novo') formulario({});
    else if (b.id === 'pod-copiar') copiar(b);
    else if (b.dataset.ep) {
      const e = estado.episodios.find((x) => x.id === b.dataset.ep);
      if (e) (Dados.podeEditar ? formulario : detalhes)(e);
    } else if (b.hasAttribute('data-fechar')) dialogo.close();
  }

  function detalhes(e) {
    const linhas = [
      ['Podcast', programa(e).nome],
      ['Convidados', (e.convidados || []).map((c) => c.nome + (c.cargo ? `, ${c.cargo}` : '')).join('\n') || 'A definir'],
      ['Gravação', e.data ? Util.dataLonga(e.data) + (e.hora ? `, às ${e.hora}` : '') : 'Sem data marcada'],
      ['Local', e.local], ['Publicação', e.publicacao && Util.dataLonga(e.publicacao)], ['Status', status(e)], ['Observações', e.obs],
    ].filter(([, v]) => v);
    dialogo.innerHTML = `<h2 id="pod-titulo">${esc(e.assunto)}</h2><dl class="pod-ver">${
      linhas.map(([t, v]) => `<dt>${t}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="pod-rodape"><button data-fechar>Fechar</button></div>`;
    dialogo.showModal();
  }

  const linhaConvidado = (c = {}) => `<div class="pod-convidado"><input name="nome" aria-label="Nome do convidado" placeholder="Nome" value="${esc(c.nome)}">
    <input name="cargo" aria-label="Cargo e empresa" placeholder="Cargo e empresa" value="${esc(c.cargo)}"><button type="button" data-tirar aria-label="Remover convidado">×</button></div>`;
  const opcoes = (pares, atual) => pares.map(([v, t]) => `<option value="${esc(v)}" ${v === atual ? 'selected' : ''}>${esc(t)}</option>`).join('');

  function formulario(e) {
    const novo = !e.id, id = e.id || Util.novoId();
    dialogo.innerHTML = `<h2 id="pod-titulo">${novo ? 'Novo episódio' : 'Editar episódio'}</h2>
      <form class="pod-form">
        <label>Podcast<select name="podcast">${opcoes(Object.entries(PODCASTS).map(([v, p]) => [v, p.nome]), e.podcast || estado.filtro)}</select></label>
        <label>Status<select name="status">${opcoes(Object.entries(STATUS_EPISODIO), e.status || 'ideia')}</select></label>
        <label class="larga">Assunto do episódio<input name="assunto" required maxlength="200" value="${esc(e.assunto)}"></label>
        <fieldset class="larga"><legend>Convidados</legend><div id="pod-convidados">${
          (e.convidados?.length ? e.convidados : [{}]).map(linhaConvidado).join('')}</div>
          <button type="button" data-mais style="margin-top:8px">Adicionar convidado</button></fieldset>
        <label>Data da gravação<input type="date" name="data" value="${esc(e.data)}"></label>
        <label>Horário<input type="time" name="hora" value="${esc(e.hora)}"></label>
        <label>Local<input name="local" maxlength="200" value="${esc(e.local)}"></label>
        <label>Data de publicação<input type="date" name="publicacao" value="${esc(e.publicacao)}"></label>
        <label class="larga">Observações<textarea name="obs" maxlength="3000">${esc(e.obs)}</textarea></label>
        ${e.alteradoPor ? `<p class="pod-vazio larga">Última alteração: ${esc(e.alteradoPor)}, ${esc(new Date(e.alteradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</p>` : ''}
        <p class="erro larga" role="alert"></p>
        <div class="pod-rodape larga">${novo ? '' : '<button type="button" class="perigo" data-excluir>Excluir</button>'}
          <button type="button" data-fechar>Cancelar</button><button class="principal">Salvar</button></div>
      </form>`;
    const form = dialogo.querySelector('form'), erro = form.querySelector('.erro');
    let conflitoVisto = '';

    const executar = async (acao) => {
      const botoes = form.querySelectorAll('.pod-rodape button');
      botoes.forEach((b) => { b.disabled = true; });
      try { await acao(); dialogo.close(); }
      catch (x) { console.error(x); erro.textContent = 'Não foi possível salvar a mudança. Tente de novo.'; }
      finally { botoes.forEach((b) => { b.disabled = false; }); }
    };

    form.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-mais')) {
        form.querySelector('#pod-convidados').insertAdjacentHTML('beforeend', linhaConvidado());
        form.querySelector('.pod-convidado:last-child input').focus();
      } else if (b.hasAttribute('data-tirar')) b.parentElement.remove();
      else if (b.hasAttribute('data-excluir')) {
        if (b.dataset.certeza) executar(() => colecao.excluir(id));
        else { b.dataset.certeza = '1'; b.textContent = 'Excluir de vez?'; }
      }
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = (n) => form.elements[n].value.trim();
      const ep = { id, podcast: v('podcast'), status: v('status'), assunto: v('assunto'), data: v('data'), hora: v('hora'), local: v('local'), publicacao: v('publicacao'), obs: v('obs'),
        convidados: [...form.querySelectorAll('.pod-convidado')].map((l) => ({ nome: l.children[0].value.trim(), cargo: l.children[1].value.trim() })).filter((c) => c.nome) };
      if (!ep.assunto) { erro.textContent = 'Escreva o assunto do episódio.'; return; }
      // Avisa uma vez se já existe gravação no mesmo dia e horário; salvar de novo confirma.
      const choque = ep.data && ep.hora && ep.status !== 'cancelado' && estado.episodios.find((x) => x.id !== id && x.status !== 'cancelado' && x.data === ep.data && x.hora === ep.hora);
      if (choque && conflitoVisto !== ep.data + ep.hora) {
        conflitoVisto = ep.data + ep.hora;
        erro.textContent = `Já existe uma gravação nesse horário: ${programa(choque).nome}, “${choque.assunto}”. Salve de novo para manter as duas.`;
        return;
      }
      executar(async () => {
        await colecao.salvar(ep);
        if (ep.data) { const d = Util.data(ep.data); estado.ano = d.getFullYear(); estado.mes = d.getMonth(); }
        if (estado.filtro && estado.filtro !== ep.podcast) estado.filtro = '';
        desenhar();
      });
    });
    dialogo.showModal();
    form.elements.assunto.focus();
  }

  // Texto pronto para colar em e-mail ou Teams: próximas gravações e episódios sem data.
  function textoAgenda() {
    const hoje = Util.iso(new Date());
    const lista = visiveis().filter((e) => !['cancelado', 'publicado'].includes(e.status));
    const linha = (e) => `• ${e.data ? Util.dataCurta(e.data) + (e.hora ? ' às ' + e.hora : '') : 'Sem data'} | ${programa(e).nome}\n  Assunto: ${e.assunto}\n  Convidados: ${
      (e.convidados || []).map((c) => c.nome + (c.cargo ? ` (${c.cargo})` : '')).join('; ') || 'a definir'}\n  Status: ${status(e)}`;
    const itens = [...lista.filter((e) => e.data >= hoje && e.data), ...lista.filter((e) => !e.data)];
    return 'Agenda de podcasts da BB Asset\n\n' + (itens.map(linha).join('\n\n') || 'Nenhuma gravação prevista.');
  }

  async function copiar(b) {
    try { await navigator.clipboard.writeText(textoAgenda()); b.textContent = 'Agenda copiada'; }
    catch { b.textContent = 'Não foi possível copiar'; }
    setTimeout(() => { b.textContent = 'Copiar agenda'; }, 2500);
  }

  App.registrar({ id: 'podcasts', nome: 'Podcasts', acesso: 'equipe', montar,
    desmontar: () => { parar?.(); estado.episodios = []; estado.pronto = false; raiz.removeEventListener('click', aoClicar); } });
}
