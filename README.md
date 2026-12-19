# Sistema de Comunicação BB Asset

Site: <https://comunicabbasset.web.app> (cópia em <https://bbassetm-hub.github.io/sistemacomunicacao/>)

| Módulo | O que faz | Quem acessa |
| --- | --- | --- |
| **Programação** | Calendário de conteúdo (podcasts Investir a Fundo e Mercado Delas, vídeos, Instagram e LinkedIn) por plataforma, tipo de conteúdo, datas, responsável e status, em visão mensal ou semanal | Equipe, com login |
| **Clipping** | Notícias sobre a BB Asset, buscadas por um robô a cada 3 horas | Público |
| **Sistema** | Versão atual e melhorias de cada versão | Público |
| **Equipe** | Inclui pessoas e define quem edita ou só visualiza | Administradores |

## Como funciona

- **Hospedagem:** GitHub Pages. Todo envio para `main` atualiza o site.
- **Agenda e acessos:** Firebase (login e Firestore). Configuração em [`docs/firebase.md`](docs/firebase.md).
- **Clipping:** `robo/clipping.py` roda no GitHub Actions e grava título, link, veículo e data em `dados/clipping.json`.

**Este repositório é público.** Não coloque aqui nomes de convidados, senhas, chaves ou documentos internos. A agenda fica só no Firebase.

## Mudanças comuns

| Para | Edite |
| --- | --- |
| Incluir palavra-chave ou veículo no clipping | `modulos/clipping/config.json` |
| Incluir plataforma, tipo de conteúdo ou status | `modulos/programacao/config.js` |
| Mudar a frequência do robô | `cron` em `.github/workflows/publicar.yml` (horário UTC) |

Ao incluir um veículo, use o feed RSS dele e confira se os termos permitem esse uso. O feed do Google Notícias não permite.

O feed do Valor guarda só umas 4 horas de notícias. Com menos buscas por dia, parte delas se perde.

## Versões

Cada mudança publicada ganha um número `MAJOR.MINOR.PATCH` (por exemplo, 1.2.0) registrado em `modulos/sistema/versoes.js`. As regras estão em [`CLAUDE.md`](CLAUDE.md). Ao publicar, o GitHub marca a versão como tag `vX.Y.Z`.

## Criar um módulo

1. Crie `modulos/nome/nome.js` e registre: `App.registrar({ id, nome, acesso, montar(elemento), desmontar() })`. `acesso` pode ser `'equipe'`, `'admin'` ou ausente (público).
2. Guarde e leia dados com `Dados.colecao('nome-da-lista')` e libere a lista em `firestore.rules`.
3. Passe todo texto digitado por `Util.esc()` antes de colocá-lo na tela.
4. Inclua o script em `index.html`.
5. Registre a novidade como nova versão em `modulos/sistema/versoes.js`.

## Testar

```
pip install playwright
python3 testes/testar.py
npx firebase-tools emulators:exec --project demo-teste "python3 testes/testar_firebase.py"
```
