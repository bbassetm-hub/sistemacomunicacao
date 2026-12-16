// Camada de dados. Os módulos só conhecem Dados.colecao(nome); trocar de banco
// (ex.: servidor interno da BB Asset) significa mudar apenas este arquivo.
//
// Modo "nuvem": página publicada no Claude, dados compartilhados e ao vivo.
// Modo "local": arquivo aberto no computador, dados só neste navegador (para testes).
const Dados = {
  modo: 'local', podeEditar: true, banco: null,

  async iniciar() {
    if (!window.claude?.use) return;
    Dados.modo = 'nuvem';
    Dados.podeEditar = false;
    const limite = (p) => Promise.race([p, new Promise((r) => setTimeout(r, 15000, null))]);
    const [banco, user] = await Promise.all([limite(window.claude.use('db')), limite(window.claude.use('user'))]);
    if (!banco) throw new Error('Não foi possível abrir os dados. Entre na sua conta do Claude e recarregue a página.');
    Dados.banco = banco;
    Dados.podeEditar = (user && await limite(user.canEdit())) ?? false;
  },

  colecao: (nome) => (Dados.modo === 'nuvem' ? colecaoNuvem(nome) : colecaoLocal(nome)),
};

function colecaoNuvem(nome) {
  const ref = Dados.banco.collection(nome);
  return {
    ouvir: (aoMudar, aoErrar) => {
      const t = setTimeout(() => aoErrar('Os dados estão demorando a responder. O que aparece aqui pode estar desatualizado.'), 10000);
      return ref.onSnapshot((s) => {
        const confirmado = !s.metadata.fromCache;
        if (confirmado) clearTimeout(t);
        aoMudar(s.docs.map((d) => ({ ...d.data(), id: d.id })), confirmado);
      }, () => { clearTimeout(t); aoErrar('A conexão com os dados caiu. Recarregue a página.'); });
    },
    salvar: ({ id, ...campos }) => ref.doc(id).set(campos),
    excluir: (id) => ref.doc(id).delete(),
  };
}

function colecaoLocal(nome) {
  const chave = 'comunicacao:' + nome;
  const ler = () => { try { return JSON.parse(localStorage.getItem(chave)) || []; } catch { return []; } };
  let avisar = () => {};
  const gravar = (lista) => { localStorage.setItem(chave, JSON.stringify(lista)); avisar(); };
  return {
    ouvir: (aoMudar) => { avisar = () => aoMudar(ler(), true); avisar(); },
    salvar: async (item) => gravar([...ler().filter((x) => x.id !== item.id), item]),
    excluir: async (id) => gravar(ler().filter((x) => x.id !== id)),
  };
}
