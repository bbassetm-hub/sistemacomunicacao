// Funções usadas por todos os módulos.
const Util = {
  // Todo texto digitado por alguém passa por aqui antes de virar HTML.
  esc: (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),

  // Datas são sempre texto AAAA-MM-DD no horário local (nunca toISOString, que muda o dia à noite).
  iso: (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  data: (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); },
  dataCurta: (iso) => Util.data(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', ''),
  dataLonga: (iso) => Util.data(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  novoId: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
};
