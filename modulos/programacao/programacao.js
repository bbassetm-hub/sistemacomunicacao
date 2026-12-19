// Módulo Programação: calendário de conteúdo da comunicação (podcasts, vídeos, Instagram e LinkedIn).
//
// Item: { id, plataforma, formato, assunto, status, responsavel, campanha, convidados: [{ nome, cargo }],
//         data, hora (gravação ou produção), local, publicacao, horaPub, link, obs }
// Um item aparece no calendário na data de gravação/produção (contorno) e na de publicação (preenchido).
// Itens antigos da agenda de podcasts têm "podcast" no lugar de "plataforma" e continuam valendo.
// A coleção continua "podcast-episodios" para não mover os dados já salvos.
{
  const { esc } = Util;
  const DIAS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  let visaoSalva = 'mes';
  try { visaoSalva = localStorage.getItem('pg-visao') || 'mes'; } catch { /* sem armazenamento */ }
  const estado = { ref: new Date(), visao: visaoSalva === 'semana' ? 'semana' : 'mes', filtro: '', itens: [], pronto: false };
  let raiz, dialogo, colecao, parar;

  const idPlat = (e) => e.plataforma || e.podcast;
  const plat = (e) => PLATAFORMAS[idPlat(e)] || { nome: 'Outra plataforma', grupo: '', sigla: '?', cor: '#555', etapa: 'Produção', formatos: {} };
  const rotulo = (p) => (p.grupo === 'Podcast' ? `Podcast ${p.nome}` : p.nome);
  const formato = (e) => plat(e).formatos[e.formato] || '';
  const status = (e) => STATUS_PROGRAMACAO[e.status] || 'Sem status';
  const nomes = (e) => (e.convidados || []).map((c) => c.nome).join(', ');
  const visiveis = () => estado.itens.filter((e) => !estado.filtro || idPlat(e) === estado.filtro);
  const inicioSemana = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  const somar = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nomeMes = (d) => d.toLocaleDateString('pt-BR', { month: 'long' });

  // Cada item vira até dois compromissos: preparo (gravação ou produção) e publicação.
  function compromissos() {
    return visiveis().flatMap((e) => [
      e.data && { e, tipo: 'preparo', nome: plat(e).etapa, data: e.data, hora: e.hora || '' },
      e.publicacao && { e, tipo: 'publicacao', nome: 'Publicação', data: e.publicacao, hora: e.horaPub || '' },
    ].filter(Boolean)).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  }

  // Primeiro e último dia mostrados na visão atual.
  function periodo() {
    if (estado.visao === 'semana') { const s = inicioSemana(estado.ref); return [s, somar(s, 6)]; }
    const r = estado.ref;
    return [new Date(r.getFullYear(), r.getMonth(), 1), new Date(r.getFullYear(), r.getMonth() + 1, 0)];
  }

  function tituloPeriodo() {
    const [s, f] = periodo();
    if (estado.visao === 'mes') return s.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    if (s.getMonth() === f.getMonth()) return `${s.getDate()} a ${f.getDate()} de ${nomeMes(f)} de ${f.getFullYear()}`;
    if (s.getFullYear() === f.getFullYear()) return `${s.getDate()} de ${nomeMes(s)} a ${f.getDate()} de ${nomeMes(f)} de ${f.getFullYear()}`;
    return `${s.getDate()} de ${nomeMes(s)} de ${s.getFullYear()} a ${f.getDate()} de ${nomeMes(f)} de ${f.getFullYear()}`;
  }

  function montar(el) {
    raiz = el;
    raiz.innerHTML = `
      <div class="pg-topo">
        <h1 id="pg-titulo-periodo"></h1>
        <div class="pg-acoes">
          <div class="pg-visoes" role="group" aria-label="Visão do calendário">
            <button data-visao="mes">Mês</button><button data-visao="semana">Semana</button></div>
          <button data-passo="-1" id="pg-anterior">←</button>
          <button data-passo="0">Hoje</button>
          <button data-passo="1" id="pg-proximo">→</button>
          <button id="pg-copiar">Copiar programação</button>
          ${Dados.podeEditar ? '<button id="pg-novo" class="principal">Nova programação</button>' : ''}
        </div>
      </div>
      <div class="pg-filtros" role="group" aria-label="Filtrar por plataforma"></div>
      <p class="pg-legenda"><span class="pg-amostra preparo"></span> Gravação ou produção <span class="pg-amostra publicacao"></span> Publicação</p>
      <div id="pg-calendario"></div>
      <section class="pg-sem-data"></section>
      <dialog id="pg-dialogo" aria-labelledby="pg-titulo"></dialog>`;
    dialogo = raiz.querySelector('dialog');
    raiz.addEventListener('click', aoClicar);
    colecao = Dados.colecao('podcast-episodios');
    parar = colecao.ouvir((lista, confirmado) => {
      estado.itens = lista;
      if (confirmado) { estado.pronto = true; if (Dados.modo === 'firebase') App.avisar(''); }
      desenhar();
    }, App.avisar);
    desenhar();
  }

  function desenhar() {
    const semana = estado.visao === 'semana';
    raiz.querySelector('#pg-titulo-periodo').textContent = tituloPeriodo();
    raiz.querySelectorAll('[data-visao]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.visao === estado.visao));
    raiz.querySelector('#pg-anterior').setAttribute('aria-label', semana ? 'Semana anterior' : 'Mês anterior');
    raiz.querySelector('#pg-proximo').setAttribute('aria-label', semana ? 'Próxima semana' : 'Próximo mês');
    raiz.querySelector('.pg-filtros').innerHTML =
      [['', { nome: 'Todas' }], ...Object.entries(PLATAFORMAS)].map(([id, p]) =>
        `<button data-filtro="${esc(id)}" aria-pressed="${estado.filtro === id}">${p.cor ? `<i style="--cor:${p.cor}"></i>` : ''}${esc(p.grupo === 'Podcast' ? `${p.nome} (podcast)` : p.nome)}</button>`).join('');

    const lista = compromissos();
    raiz.querySelector('#pg-calendario').innerHTML = semana ? gradeSemana(lista) : gradeMes(lista);

    const semData = visiveis().filter((e) => !e.data && !e.publicacao).sort((a, b) => a.assunto.localeCompare(b.assunto));
    raiz.querySelector('.pg-sem-data').innerHTML = !estado.pronto && !estado.itens.length ? '<p class="pg-vazio">Carregando…</p>'
      : semData.length ? `<h2>Sem data marcada <span class="mudo">(${semData.length})</span></h2><div class="pg-banco">${semData.map(item).join('')}</div>` : '';
  }

  const botaoDia = (iso, texto, classe = 'pg-dia') => (Dados.podeEditar
    ? `<button class="${classe}" data-dia="${iso}" aria-label="Nova programação em ${Util.dataLonga(iso)}">${texto}</button>`
    : `<span class="${classe}">${texto}</span>`);

  function gradeMes(lista) {
    const [primeiro, ultimo] = periodo(), inicio = inicioSemana(primeiro), hoje = Util.iso(new Date());
    const semanas = Math.ceil((((primeiro.getDay() + 6) % 7) + ultimo.getDate()) / 7);
    const celula = (i) => {
      const d = somar(inicio, i), iso = Util.iso(d);
      return `<td class="${d.getMonth() !== primeiro.getMonth() ? 'fora' : ''} ${iso === hoje ? 'hoje' : ''}">${botaoDia(iso, d.getDate())}${
        lista.filter((c) => c.data === iso).map(ficha).join('')}</td>`;
    };
    return `<table class="pg-grade"><thead><tr>${DIAS.map((d) => `<th scope="col">${d}</th>`).join('')}</tr></thead><tbody>${
      Array.from({ length: semanas }, (_, s) => `<tr>${Array.from({ length: 7 }, (_, d) => celula(s * 7 + d)).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function gradeSemana(lista) {
    const [inicio] = periodo(), hoje = Util.iso(new Date());
    return `<div class="pg-semana">${Array.from({ length: 7 }, (_, i) => {
      const d = somar(inicio, i), iso = Util.iso(d), doDia = lista.filter((c) => c.data === iso);
      return `<section class="pg-coluna ${iso === hoje ? 'hoje' : ''}"><h3>${botaoDia(iso,
        `<span>${DIAS[i]}</span> <b>${d.getDate()}</b>${Dados.podeEditar ? '<span class="pg-mais" aria-hidden="true">+</span>' : ''}`, 'pg-cabeca')}</h3>${
        doDia.map(cartao).join('') || '<p class="pg-vazio">Nada programado</p>'}</section>`;
    }).join('')}</div>`;
  }

  const descricao = (c) => `${c.nome}${c.hora ? ' às ' + c.hora : ''}: ${rotulo(plat(c.e))}${formato(c.e) ? ', ' + formato(c.e) : ''}, ${c.e.assunto}`;

  const ficha = (c) => `<button class="pg-ficha ${c.tipo} ${c.e.status === 'cancelado' ? 'cancelado' : ''}" style="--cor:${plat(c.e).cor}" data-item="${esc(c.e.id)}"
    aria-label="${esc(descricao(c))}"><span>${esc(c.hora)} ${esc(plat(c.e).sigla)}${formato(c.e) ? ' · ' + esc(formato(c.e)) : ''}</span><span>${esc(c.e.assunto)}</span></button>`;

  const cartao = (c) => `<button class="pg-cartao ${c.tipo} ${c.e.status === 'cancelado' ? 'cancelado' : ''}" style="--cor:${plat(c.e).cor}" data-item="${esc(c.e.id)}">
    <span class="pg-quando">${esc(c.hora || 'Sem horário')} · ${esc(c.nome)}</span>
    <span class="pg-plat">${esc(rotulo(plat(c.e)))}${formato(c.e) ? ' · ' + esc(formato(c.e)) : ''}</span>
    <b>${esc(c.e.assunto)}</b>
    ${nomes(c.e) ? `<span>Com ${esc(nomes(c.e))}</span>` : ''}
    ${c.tipo === 'preparo' && c.e.local ? `<span>Local: ${esc(c.e.local)}</span>` : ''}
    ${c.e.responsavel ? `<span>Responsável: ${esc(c.e.responsavel)}</span>` : ''}
    <span class="pg-status">${esc(status(c.e))}</span></button>`;

  const item = (e) => `<button class="pg-item" style="--cor:${plat(e).cor}" data-item="${esc(e.id)}">
    <span class="pg-plat">${esc(rotulo(plat(e)))}${formato(e) ? ' · ' + esc(formato(e)) : ''}</span><b>${esc(e.assunto)}</b>
    <span>${[nomes(e), e.responsavel && 'Resp.: ' + e.responsavel, status(e)].filter(Boolean).map(esc).join(' · ')}</span></button>`;

  function aoClicar(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.passo !== undefined) {
      const passo = Number(b.dataset.passo), r = estado.ref;
      estado.ref = !passo ? new Date() : estado.visao === 'semana' ? somar(r, 7 * passo) : new Date(r.getFullYear(), r.getMonth() + passo, 1);
      desenhar();
    } else if (b.dataset.visao) {
      // Ao voltar para o mês, fica no mês da semana que estava aberta.
      if (estado.visao === 'semana' && b.dataset.visao === 'mes') estado.ref = inicioSemana(estado.ref);
      estado.visao = b.dataset.visao;
      try { localStorage.setItem('pg-visao', estado.visao); } catch { /* sem armazenamento */ }
      desenhar(); raiz.querySelector(`[data-visao="${estado.visao}"]`).focus();
    } else if (b.dataset.filtro !== undefined) {
      estado.filtro = b.dataset.filtro; desenhar();
      raiz.querySelector(`[data-filtro="${estado.filtro}"]`).focus();
    } else if (b.dataset.dia) formulario({ data: b.dataset.dia });
    else if (b.id === 'pg-novo') formulario({});
    else if (b.id === 'pg-copiar') copiar(b);
    else if (b.dataset.item) {
      const e = estado.itens.find((x) => x.id === b.dataset.item);
      if (e) (Dados.podeEditar ? formulario : detalhes)(e);
    } else if (b.hasAttribute('data-fechar')) dialogo.close();
  }

  const quando = (d, h) => d && Util.dataLonga(d) + (h ? `, às ${h}` : '');

  function detalhes(e) {
    const linhas = [
      ['Plataforma', rotulo(plat(e))], ['Tipo de conteúdo', formato(e)], ['Status', status(e)], ['Responsável', e.responsavel],
      ['Campanha ou tema', e.campanha],
      ['Convidados ou participantes', (e.convidados || []).map((c) => c.nome + (c.cargo ? `, ${c.cargo}` : '')).join('\n')],
      [plat(e).etapa, quando(e.data, e.hora)], ['Local', e.local], ['Publicação', quando(e.publicacao, e.horaPub)],
      ['Link', e.link], ['Observações', e.obs],
    ].filter(([, v]) => v);
    dialogo.innerHTML = `<h2 id="pg-titulo">${esc(e.assunto)}</h2><dl class="pg-ver">${
      linhas.map(([t, v]) => `<dt>${esc(t)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="pg-rodape"><button data-fechar>Fechar</button></div>`;
    dialogo.showModal();
  }

  const linhaConvidado = (c = {}) => `<div class="pg-convidado"><input name="nome" aria-label="Nome" placeholder="Nome" value="${esc(c.nome)}">
    <input name="cargo" aria-label="Cargo e empresa" placeholder="Cargo e empresa" value="${esc(c.cargo)}"><button type="button" data-tirar aria-label="Remover pessoa">×</button></div>`;
  const opcoes = (pares, atual) => pares.map(([v, t]) => `<option value="${esc(v)}" ${v === atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const opcoesPlataforma = (atual) => {
    const grupos = Object.entries(PLATAFORMAS).reduce((m, [id, p]) => m.set(p.grupo, [...(m.get(p.grupo) || []), [id, p]]), new Map());
    return [...grupos].map(([g, ps]) => (ps.length > 1
      ? `<optgroup label="${esc(g)}">${opcoes(ps.map(([id, p]) => [id, p.nome]), atual)}</optgroup>`
      : opcoes(ps.map(([id, p]) => [id, p.nome]), atual))).join('');
  };

  function formulario(e) {
    const novo = !e.id, id = e.id || Util.novoId();
    const inicial = idPlat(e) || estado.filtro || Object.keys(PLATAFORMAS)[0];
    dialogo.innerHTML = `<h2 id="pg-titulo">${novo ? 'Nova programação' : 'Editar programação'}</h2>
      <form class="pg-form">
        <label>Plataforma<select name="plataforma">${opcoesPlataforma(inicial)}</select></label>
        <label>Tipo de conteúdo<select name="formato"></select></label>
        <label>Status<select name="status">${opcoes(Object.entries(STATUS_PROGRAMACAO), e.status || 'ideia')}</select></label>
        <label>Responsável<input name="responsavel" maxlength="100" value="${esc(e.responsavel)}"></label>
        <label class="larga">Assunto ou título<input name="assunto" required maxlength="200" value="${esc(e.assunto)}"></label>
        <label>Campanha ou tema<input name="campanha" maxlength="100" value="${esc(e.campanha)}"></label>
        <label>Link do conteúdo<input name="link" type="url" maxlength="500" placeholder="https://" value="${esc(e.link)}"></label>
        <fieldset class="larga"><legend>Convidados ou participantes</legend><div id="pg-convidados">${
          (e.convidados?.length ? e.convidados : [{}]).map(linhaConvidado).join('')}</div>
          <button type="button" data-mais style="margin-top:8px">Adicionar pessoa</button></fieldset>
        <label><span data-etapa></span><input type="date" name="data" value="${esc(e.data)}"></label>
        <label>Horário<input type="time" name="hora" value="${esc(e.hora)}"></label>
        <label>Data de publicação<input type="date" name="publicacao" value="${esc(e.publicacao)}"></label>
        <label>Horário da publicação<input type="time" name="horaPub" value="${esc(e.horaPub)}"></label>
        <label class="larga">Local<input name="local" maxlength="200" value="${esc(e.local)}"></label>
        <label class="larga">Observações ou legenda<textarea name="obs" maxlength="3000">${esc(e.obs)}</textarea></label>
        ${e.alteradoPor ? `<p class="pg-vazio larga">Última alteração: ${esc(e.alteradoPor)}, ${esc(new Date(e.alteradoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</p>` : ''}
        <p class="erro larga" role="alert"></p>
        <div class="pg-rodape larga">${novo ? '' : '<button type="button" class="perigo" data-excluir>Excluir</button>'}
          <button type="button" data-fechar>Cancelar</button><button class="principal">Salvar</button></div>
      </form>`;
    const form = dialogo.querySelector('form'), erro = form.querySelector('.erro');
    let conflitoVisto = '';

    // O tipo de conteúdo e o nome da data de preparo dependem da plataforma.
    const ajustar = () => {
      const p = PLATAFORMAS[form.elements.plataforma.value], atual = form.elements.formato.value || e.formato;
      form.elements.formato.innerHTML = opcoes(Object.entries(p.formatos), atual);
      form.querySelector('[data-etapa]').textContent = `Data da ${p.etapa.toLowerCase()}`;
    };
    form.elements.plataforma.addEventListener('change', ajustar);
    ajustar();

    const executar = async (acao) => {
      const botoes = form.querySelectorAll('.pg-rodape button');
      botoes.forEach((b) => { b.disabled = true; });
      try { await acao(); dialogo.close(); }
      catch (x) { console.error(x); erro.textContent = 'Não foi possível salvar a mudança. Tente de novo.'; }
      finally { botoes.forEach((b) => { b.disabled = false; }); }
    };

    form.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.hasAttribute('data-mais')) {
        form.querySelector('#pg-convidados').insertAdjacentHTML('beforeend', linhaConvidado());
        form.querySelector('.pg-convidado:last-child input').focus();
      } else if (b.hasAttribute('data-tirar')) b.parentElement.remove();
      else if (b.hasAttribute('data-excluir')) {
        if (b.dataset.certeza) executar(() => colecao.excluir(id));
        else { b.dataset.certeza = '1'; b.textContent = 'Excluir de vez?'; }
      }
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = (n) => form.elements[n].value.trim();
      const it = { id, plataforma: v('plataforma'), formato: v('formato'), status: v('status'), responsavel: v('responsavel'), assunto: v('assunto'),
        campanha: v('campanha'), link: v('link'), data: v('data'), hora: v('hora'), publicacao: v('publicacao'), horaPub: v('horaPub'), local: v('local'), obs: v('obs'),
        convidados: [...form.querySelectorAll('.pg-convidado')].map((l) => ({ nome: l.children[0].value.trim(), cargo: l.children[1].value.trim() })).filter((c) => c.nome) };
      if (!it.assunto) { erro.textContent = 'Escreva o assunto ou título.'; return; }
      if (it.link && !/^https?:\/\//.test(it.link)) { erro.textContent = 'O link precisa começar com https://'; return; }
      if (it.data && it.publicacao && it.publicacao < it.data) { erro.textContent = `A publicação está antes da ${plat(it).etapa.toLowerCase()}. Confira as datas.`; return; }
      // Avisa uma vez se já existe gravação ou produção no mesmo dia e horário; salvar de novo confirma.
      const choque = it.data && it.hora && it.status !== 'cancelado' && estado.itens.find((x) => x.id !== id && x.status !== 'cancelado' && x.data === it.data && x.hora === it.hora);
      if (choque && conflitoVisto !== it.data + it.hora) {
        conflitoVisto = it.data + it.hora;
        erro.textContent = `Já existe algo nesse horário: ${rotulo(plat(choque))}, “${choque.assunto}”. Salve de novo para manter os dois.`;
        return;
      }
      executar(async () => {
        await colecao.salvar(it);
        const alvo = it.data || it.publicacao;
        if (alvo) estado.ref = Util.data(alvo);
        if (estado.filtro && estado.filtro !== it.plataforma) estado.filtro = '';
        desenhar();
      });
    });
    dialogo.showModal();
    form.elements.assunto.focus();
  }

  // Texto pronto para colar em e-mail ou Teams com o período que está na tela.
  function textoProgramacao() {
    const [s, f] = periodo(), de = Util.iso(s), ate = Util.iso(f);
    const lista = compromissos().filter((c) => c.data >= de && c.data <= ate && c.e.status !== 'cancelado');
    const linha = (c) => [`• ${Util.dataCurta(c.data)}${c.hora ? ' às ' + c.hora : ''} | ${c.nome} | ${rotulo(plat(c.e))}${formato(c.e) ? ' · ' + formato(c.e) : ''}`,
      `  ${c.e.assunto}`,
      nomes(c.e) && `  Com: ${(c.e.convidados || []).map((p) => p.nome + (p.cargo ? ` (${p.cargo})` : '')).join('; ')}`,
      c.e.responsavel && `  Responsável: ${c.e.responsavel}`,
      `  Status: ${status(c.e)}`].filter(Boolean).join('\n');
    const titulo = estado.visao === 'semana' ? `semana de ${tituloPeriodo()}` : tituloPeriodo();
    return `Programação da Comunicação BB Asset: ${titulo}\n\n` + (lista.map(linha).join('\n\n') || 'Nada programado neste período.');
  }

  async function copiar(b) {
    try { await navigator.clipboard.writeText(textoProgramacao()); b.textContent = 'Programação copiada'; }
    catch { b.textContent = 'Não foi possível copiar'; }
    setTimeout(() => { b.textContent = 'Copiar programação'; }, 2500);
  }

  App.registrar({ id: 'programacao', nome: 'Programação', acesso: 'equipe', montar,
    desmontar: () => { parar?.(); estado.itens = []; estado.pronto = false; raiz.removeEventListener('click', aoClicar); } });
}
