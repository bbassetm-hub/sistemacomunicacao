// Módulo Sistema (público): versão atual e melhorias de cada versão, lidas de versoes.js.
{
  const { esc } = Util;
  const TIPOS = { grande: 'Versão grande', melhoria: 'Melhoria', correcao: 'Correção' };
  const dataBr = (d) => Util.data(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

  function montar(el) {
    const [atual] = VERSOES;
    el.innerHTML = `<div class="si">
      <h1 class="titulo">Sistema</h1>
      <p class="si-atual">Versão atual: <b>${esc(atual.versao)}</b>, de ${esc(dataBr(atual.data))}</p>
      <details class="si-regra"><summary>Como as versões são numeradas</summary>
        <p>Cada número tem três partes, como <b>1.2.0</b>:</p>
        <ul><li><b>Primeiro número</b>: mudança grande, que muda o jeito de usar o sistema.</li>
          <li><b>Segundo número</b>: melhoria ou novidade.</li>
          <li><b>Terceiro número</b>: correção ou pequeno ajuste.</li></ul></details>
      <h2>Melhorias por versão</h2>
      ${VERSOES.map((v) => `<section class="si-versao">
        <h3><span>${esc(v.versao)}</span> ${esc(v.titulo)}</h3>
        <p class="mudo"><span class="si-tipo si-${esc(v.tipo)}">${esc(TIPOS[v.tipo] || v.tipo)}</span> ${esc(dataBr(v.data))}</p>
        <ul>${v.itens.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}
    </div>`;
  }

  App.registrar({ id: 'sistema', nome: 'Sistema', montar });
  // Rodapé com a versão em todas as páginas
  const pe = document.getElementById('rodape');
  if (pe) pe.innerHTML = `Versão <a href="#sistema">${esc(VERSOES[0].versao)}</a>`;
}
