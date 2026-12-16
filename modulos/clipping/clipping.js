// Módulo Clipping (público): mostra dados/clipping.json, atualizado pelo robô em robo/clipping.py.
{
  const { esc } = Util;
  let base = null, relogio, filtro = { busca: '', dias: '30', termo: '', veiculo: '' };
  const simples = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  async function montar(el) {
    el.innerHTML = `<div class="cl-topo"><div><h1 class="titulo">Clipping</h1><p class="mudo" id="cl-status">Carregando…</p></div>
        <div class="linha"><button id="cl-copiar" class="principal">Copiar clipping</button></div></div>
      <div class="cl-filtros"><label>Buscar no título<input type="search" id="cl-busca" value="${esc(filtro.busca)}"></label>
        <label>Período<select id="cl-dias"><option value="1">Hoje</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="365">Último ano</option></select></label>
        <label>Termo<select id="cl-termo"></select></label><label>Veículo<select id="cl-veiculo"></select></label></div>
      <div id="cl-lista"></div>
      <p class="cl-pe">Busca automática a cada 3 horas nos feeds dos veículos e no <a href="https://www.gdeltproject.org/" target="_blank" rel="noopener">GDELT Project</a>.
        A lista pode não ter tudo: <a href="https://news.google.com/search?q=%22BB%20Asset%22%20when%3A7d&amp;hl=pt-BR&amp;gl=BR&amp;ceid=BR%3Apt-419" target="_blank" rel="noopener">confira no Google Notícias</a>.</p>`;
    const q = (id) => el.querySelector('#cl-' + id);
    q('dias').value = filtro.dias;
    for (const id of ['busca', 'dias', 'termo', 'veiculo']) q(id).addEventListener('input', (e) => { filtro[id] = e.target.value; desenhar(); });
    q('copiar').addEventListener('click', async (e) => {
      const b = e.target, lista = filtradas();
      const texto = `Clipping BB Asset (${lista.length} ${lista.length === 1 ? 'notícia' : 'notícias'})\n\n` + lista.map((n) => `• ${dataBr(n)} | ${n.veiculo}\n  ${n.titulo}\n  ${n.link}`).join('\n\n');
      try { await navigator.clipboard.writeText(texto); b.textContent = 'Clipping copiado'; } catch { b.textContent = 'Não foi possível copiar'; }
      setTimeout(() => { b.textContent = 'Copiar clipping'; }, 2500);
    });

    const dia = (n) => Util.iso(new Date(n.data));
    const dataBr = (n) => new Date(n.data).toLocaleDateString('pt-BR');
    const filtradas = () => {
      const limite = new Date(); limite.setDate(limite.getDate() - Number(filtro.dias) + 1);
      const desde = Util.iso(limite), busca = simples(filtro.busca.trim());
      return (base?.noticias || []).filter((n) => dia(n) >= desde && (!filtro.termo || n.termos.includes(filtro.termo))
        && (!filtro.veiculo || n.veiculo === filtro.veiculo) && simples(n.titulo).includes(busca));
    };

    function desenhar() {
      const grupos = Map.groupBy ? Map.groupBy(filtradas(), dia) : filtradas().reduce((m, n) => m.set(dia(n), [...(m.get(dia(n)) || []), n]), new Map());
      q('lista').innerHTML = [...grupos].map(([d, ns]) => `<section class="cl-dia"><h2>${esc(Util.data(d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }))}</h2><ul>${
        ns.map((n) => `<li><a href="${/^https?:\/\//.test(n.link) ? esc(n.link) : '#'}" target="_blank" rel="noopener noreferrer">${esc(n.titulo)}</a><span>${esc(n.veiculo)} · ${esc(n.termos.join(', '))}</span></li>`).join('')}</ul></section>`).join('')
        || '<p class="mudo">Nenhuma notícia com esses filtros.</p>';
    }

    async function carregar() {
      try {
        const r = await fetch('dados/clipping.json', { cache: 'no-cache' });
        if (!r.ok) throw new Error(r.status);
        base = await r.json();
      } catch (e) {
        console.error(e);
        q('status').textContent = base ? 'Não foi possível atualizar agora. A lista pode estar desatualizada.' : 'Não foi possível carregar as notícias.';
        return;
      }
      const hora = new Date(base.verificado), atraso = Date.now() - hora > 12 * 36e5;
      q('status').textContent = `${atraso ? 'Atenção: o robô está parado. ' : ''}Última busca: ${hora.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${base.falhas.length ? `. Sem resposta: ${base.falhas.join(', ')}` : ''}`;
      for (const [id, campo] of [['termo', (n) => n.termos], ['veiculo', (n) => [n.veiculo]]]) {
        const valores = [...new Set(base.noticias.flatMap(campo))].sort((a, b) => a.localeCompare(b));
        if (filtro[id] && !valores.includes(filtro[id])) filtro[id] = '';
        q(id).innerHTML = '<option value="">Todos</option>' + valores.map((v) => `<option ${v === filtro[id] ? 'selected' : ''}>${esc(v)}</option>`).join('');
      }
      desenhar();
    }
    relogio = setInterval(carregar, 10 * 60 * 1000);
    await carregar();
  }

  App.registrar({ id: 'clipping', nome: 'Clipping', montar, desmontar: () => clearInterval(relogio) });
}
