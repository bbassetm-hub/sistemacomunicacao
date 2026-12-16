// Tela de entrada: aparece nos módulos que exigem login.
const Entrada = {
  erros: {
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Esse e-mail já tem conta. Use "Entrar" ou "Esqueci a senha".',
    'auth/weak-password': 'Use uma senha mais forte, com pelo menos 8 caracteres.',
    'auth/password-does-not-meet-requirements': 'Use uma senha mais forte, com pelo menos 8 caracteres.',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.',
    'auth/popup-closed-by-user': '',
    'auth/cancelled-popup-request': '',
  },

  montar(el) {
    const { fb, auth, usuario } = Dados;
    const esc = Util.esc;
    if (usuario) {
      el.innerHTML = usuario.verificado
        ? `<section class="entrada"><h1>Acesso pendente</h1><p>Você entrou como <b>${esc(usuario.email)}</b>, mas esse e-mail ainda não está na equipe. Peça a um administrador para incluir exatamente esse endereço. A tela abre sozinha quando isso acontecer.</p></section>`
        : `<section class="entrada"><h1>Confirme seu e-mail</h1><p>Enviamos um link para <b>${esc(usuario.email)}</b>. Abra o link e volte aqui. Se não achar, olhe o spam.</p>
           <p class="erro" role="alert"></p><button class="principal" data-ja>Já confirmei</button> <button data-reenviar>Enviar de novo</button></section>`;
      const erro = el.querySelector('.erro');
      el.querySelector('[data-ja]')?.addEventListener('click', async () => {
        try {
          await auth.currentUser.reload();
          if (!auth.currentUser.emailVerified) { erro.textContent = 'O e-mail ainda não foi confirmado.'; return; }
          await auth.currentUser.getIdToken(true);
          location.reload();
        } catch { erro.textContent = 'Não deu certo. Tente de novo.'; }
      });
      el.querySelector('[data-reenviar]')?.addEventListener('click', async () => {
        try { await fb.sendEmailVerification(auth.currentUser); erro.textContent = 'Link enviado.'; }
        catch (e) { erro.textContent = Entrada.texto(e); }
      });
      return;
    }

    el.innerHTML = `<section class="entrada"><h1>Entrar</h1><p>A agenda é só para a equipe. Use o e-mail que o administrador cadastrou.</p>
      <button type="button" data-google>Entrar com Google</button>
      <form><label>E-mail<input type="email" name="email" autocomplete="username" required></label>
        <label>Senha<input type="password" name="senha" autocomplete="current-password" required minlength="8"></label>
        <p class="erro" role="alert"></p>
        <div class="linha"><button class="principal">Entrar</button><button type="button" data-criar>Primeiro acesso</button><button type="button" data-esqueci>Esqueci a senha</button></div></form></section>`;
    const form = el.querySelector('form'), erro = el.querySelector('.erro');
    const tentar = async (acao) => { erro.textContent = ''; try { await acao(); } catch (e) { erro.textContent = Entrada.texto(e); } };
    const campos = () => [form.elements.email.value.trim(), form.elements.senha.value];
    form.addEventListener('submit', (e) => { e.preventDefault(); tentar(() => fb.signInWithEmailAndPassword(auth, ...campos())); });
    el.querySelector('[data-google]').addEventListener('click', () => tentar(() => fb.signInWithPopup(auth, new fb.GoogleAuthProvider())));
    el.querySelector('[data-criar]').addEventListener('click', () => {
      if (!form.reportValidity()) return;
      tentar(async () => { const c = await fb.createUserWithEmailAndPassword(auth, ...campos()); await fb.sendEmailVerification(c.user); });
    });
    el.querySelector('[data-esqueci]').addEventListener('click', () => {
      if (!form.elements.email.reportValidity()) return;
      tentar(async () => { await fb.sendPasswordResetEmail(auth, campos()[0]); erro.textContent = 'Se esse e-mail tiver conta, o link para trocar a senha chega em instantes.'; });
    });
  },

  texto: (e) => { console.error(e); return Entrada.erros[e.code] ?? 'Não deu certo. Confira a conexão e tente de novo.'; },
};
