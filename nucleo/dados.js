// Camada de dados e de acesso. Os módulos só conhecem Dados.colecao(nome) e Dados.papel.
//
// Modo "firebase": login e banco compartilhado, atualizado ao vivo.
// Modo "local": enquanto firebase-config.js estiver vazio, dados só neste navegador (para testes).
const PAPEIS = { admin: 'Administrador', editor: 'Edita a agenda', leitor: 'Só visualiza' };

const Dados = {
  modo: 'local',
  usuario: null, // { email, verificado }
  papel: null, // admin, editor, leitor ou null (sem acesso)
  get podeEditar() { return Dados.modo === 'local' || ['admin', 'editor'].includes(Dados.papel); },
  fb: null, auth: null, banco: null,

  // aoMudar roda sempre que alguém entra, sai ou tem o acesso alterado.
  async iniciar(aoMudar) {
    const config = typeof window.FIREBASE_TESTE !== 'undefined' && location.hostname === 'localhost' ? window.FIREBASE_TESTE : FIREBASE;
    if (!config) { aoMudar(); return; }
    Dados.modo = 'firebase';
    const sdk = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
    const [app, auth, store] = await Promise.all(['app', 'auth', 'firestore'].map((m) => import(`${sdk}${m}.js`)));
    Dados.fb = { ...auth, ...store };
    const a = app.initializeApp(config);
    Dados.auth = auth.getAuth(a);
    Dados.auth.languageCode = 'pt-BR';
    Dados.banco = store.getFirestore(a);
    if (config.emulador) {
      auth.connectAuthEmulator(Dados.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      store.connectFirestoreEmulator(Dados.banco, '127.0.0.1', 8080);
    }
    let pararPapel = null;
    auth.onAuthStateChanged(Dados.auth, (u) => {
      pararPapel?.(); pararPapel = null;
      Dados.papel = null;
      Dados.usuario = u && { email: u.email.toLowerCase(), verificado: u.emailVerified };
      if (!u?.emailVerified) { aoMudar(); return; }
      pararPapel = store.onSnapshot(store.doc(Dados.banco, 'equipe', Dados.usuario.email),
        (d) => { const papel = d.data()?.papel || null; if (papel !== Dados.papel || !d.exists()) { Dados.papel = papel; aoMudar(); } },
        () => { Dados.papel = null; aoMudar(); App.avisar('Não foi possível conferir seu acesso. Recarregue a página.'); });
    });
  },

  colecao: (nome) => (Dados.modo === 'firebase' ? colecaoFirebase(nome) : colecaoLocal(nome)),
};

function colecaoFirebase(nome) {
  const { collection, doc, onSnapshot, setDoc, deleteDoc } = Dados.fb;
  const ref = collection(Dados.banco, nome);
  return {
    ouvir: (aoMudar, aoErrar) => {
      const t = setTimeout(() => aoErrar('Os dados estão demorando a responder. O que aparece aqui pode estar desatualizado.'), 10000);
      const parar = onSnapshot(ref, (s) => {
        const confirmado = !s.metadata.fromCache;
        if (confirmado) clearTimeout(t);
        aoMudar(s.docs.map((d) => ({ ...d.data(), id: d.id })), confirmado);
      }, () => { clearTimeout(t); aoErrar('A conexão com os dados caiu. Recarregue a página.'); });
      return () => { clearTimeout(t); parar(); };
    },
    salvar: ({ id, ...campos }) => setDoc(doc(ref, id), { ...campos, alteradoPor: Dados.usuario.email, alteradoEm: Date.now() }),
    excluir: (id) => deleteDoc(doc(ref, id)),
  };
}

function colecaoLocal(nome) {
  const chave = 'comunicacao:' + nome;
  const ler = () => { try { return JSON.parse(localStorage.getItem(chave)) || []; } catch { return []; } };
  let avisar = () => {};
  const gravar = (lista) => { localStorage.setItem(chave, JSON.stringify(lista)); avisar(); };
  return {
    ouvir: (aoMudar) => { avisar = () => aoMudar(ler(), true); avisar(); return () => { avisar = () => {}; }; },
    salvar: async (item) => gravar([...ler().filter((x) => x.id !== item.id), item]),
    excluir: async (id) => gravar(ler().filter((x) => x.id !== id)),
  };
}
