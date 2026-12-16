# Conectar o Firebase

Leva uns 10 minutos. Use o plano **Spark**, sem cadastrar cartão: ao atingir o limite diário, o serviço pausa em vez de cobrar.

## 1. Criar o projeto
1. Entre em <https://console.firebase.google.com> com a conta que será dona do sistema e crie um projeto. O Google Analytics não é necessário.

## 2. Ligar o login
1. Em **Authentication**, clique em começar e ative **E-mail/senha** e **Google**.
2. Em **Configurações > Domínios autorizados**, adicione `comunicabbasset.web.app` e `bbassetm-hub.github.io`.

## 3. Criar o banco
1. Em **Firestore Database**, crie um banco na edição **Standard**, no **modo de produção**. A região `southamerica-east1` é São Paulo e não pode ser trocada depois.
2. Na aba **Regras**, apague tudo, cole o conteúdo de [`firestore.rules`](../firestore.rules) e publique.

## 4. Cadastrar o primeiro administrador
Na aba **Dados** do Firestore:
1. Inicie a coleção `equipe`.
2. No **ID do documento**, coloque seu e-mail, todo em minúsculas.
3. Crie dois campos de texto: `nome` com seu nome e `papel` com o valor `admin`.

Os demais são incluídos pela tela **Equipe** do próprio site.

## 5. Conectar o site
1. Em **Configurações do projeto > Seus apps**, registre um app da Web. Não marque o Firebase Hosting.
2. Copie o bloco `firebaseConfig` para [`nucleo/firebase-config.js`](../nucleo/firebase-config.js):

```js
const FIREBASE = {
  apiKey: '...',
  authDomain: '...',
  projectId: '...',
  appId: '...',
};
```

Esse bloco pode ficar público. **Chave de conta de serviço (arquivo JSON) e senhas, nunca.**

## Backup
O plano gratuito não faz backup automático do banco. O botão **Copiar agenda** gera uma cópia em texto das próximas gravações.
