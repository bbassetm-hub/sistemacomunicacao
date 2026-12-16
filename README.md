# Sistema de Comunicação BB Asset

Sistema modular da área de comunicação. O primeiro módulo é a **agenda de podcasts** (Mercado Delas e Investir a Fundo): convidados, data de gravação, assunto e status de cada episódio.

## Estrutura

| Pasta | O que tem |
| --- | --- |
| `index.html` | Página que carrega o núcleo e os módulos |
| `nucleo/` | Visual, navegação e camada de dados, comuns a todos os módulos |
| `modulos/podcasts/` | Agenda de podcasts. Programas e status ficam em `config.js` |
| `testes/` | Teste automático da agenda |

## Onde ficam os dados

**Nenhum dado de convidado fica neste repositório.** Aqui há só código.

- **Página publicada no Claude:** dados compartilhados e ao vivo. O dono e os editores alteram; os demais só visualizam.
- **`index.html` aberto no computador:** modo de teste, com dados apenas naquele navegador.

Para usar outro banco de dados no futuro, basta mudar `nucleo/dados.js`.

## Criar um módulo

1. Crie `modulos/nome/nome.js` e registre o módulo:

   ```js
   App.registrar({
     id: 'nome',
     nome: 'Nome no menu',
     montar(elemento) { /* desenha a tela */ },
     desmontar() { /* opcional: limpa ao sair */ },
   });
   ```

2. Guarde e leia dados com `Dados.colecao('nome-da-lista')` (`ouvir`, `salvar`, `excluir`).
3. Passe todo texto digitado por `Util.esc()` antes de colocá-lo na tela.
4. Inclua o script em `index.html`.

Mudanças no repositório não atualizam sozinhas a página publicada: é preciso publicar de novo.

## Testar

```
pip install playwright
python3 testes/testar.py
```
