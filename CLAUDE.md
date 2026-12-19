# Instruções para quem altera este repositório

## Versões

Toda mudança que vai para o site ganha uma versão nova, registrada no topo de `modulos/sistema/versoes.js`. O menu **Sistema** e o rodapé leem desse arquivo, e o GitHub Actions marca a versão no repositório (tag `vX.Y.Z`) ao publicar.

Formato `MAJOR.MINOR.PATCH` (versionamento semântico):

| Sobe | Quando | `tipo` |
| --- | --- | --- |
| **MAJOR** (1.4.2 → 2.0.0) | Muda o jeito de usar para todos: reorganiza menus, troca o login, apaga ou migra dados, muda o endereço principal | `grande` |
| **MINOR** (1.4.2 → 1.5.0) | Novidade: módulo, tela, campo, filtro, botão, nova fonte do clipping | `melhoria` |
| **PATCH** (1.4.2 → 1.4.3) | Correção ou ajuste sem novidade: erro, texto, visual, desempenho | `correcao` |

- Ao subir um número, zere os da direita.
- Várias mudanças enviadas juntas viram uma versão só, pelo maior tipo entre elas.
- Não ganham versão: atualizações do robô (`dados/clipping.json`), mudanças só em testes, documentação ou scripts que não alteram o site.
- Escreva os itens para a equipe de comunicação, não para programadores: o que mudou para quem usa, em uma frase cada.
- Use a data do dia da publicação (`AAAA-MM-DD`) e não altere versões antigas.

## Antes de enviar

```
python3 testes/testar.py
```
