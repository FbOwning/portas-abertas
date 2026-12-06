# Portas Abertas

Jogo idle em português: você abre uma loja e precisa mantê-la aberta.
Web app instalável na tela inicial do iPhone, funciona sem internet.

## Arquivos

| Arquivo | Para quê |
| --- | --- |
| `config.js` | **Todos os números do jogo.** Ajuste aqui. |
| `engine.js` | Regras (tempo fora, problemas, crise, falência, recomeço). |
| `ui.js`, `index.html`, `style.css` | Tela. |
| `scene.js` | Lojinha animada (funcionário, clientes, efeitos). Pronta para vários funcionários: `cena.definirFuncionarios(n)`. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalação e modo offline. |
| `tests/` | Testes das regras: `npm test` (precisa de Node 18+). |

## Regras desta versão

- A loja vende e gasta sozinha; fora do jogo rende por até 8 horas.
- Problemas chegam a cada 25–50 min. Fora do jogo acumulam até 3. Com você
  presente e 3 pendentes, o próximo faz o mais antigo ser cobrado sozinho.
- Cada pendência corta 10% das vendas.
- Cada punição sofrida dá 10% de resistência àquele tipo (máximo 50%), para sempre.
- Boleto pode ser negociado no minigame (toque no centro = sem juros).
- Caixa em zero ou menos = crise: a loja para e você tem 3 ações (cada uma uma vez).
  Se o caixa não voltar ao positivo, a loja quebra. A falência só acontece com
  você presente: fora do jogo a loja no máximo entra em crise e espera.
- No recomeço você mantém resistências e conquistas.

## Publicar uma atualização

Depois de mudar arquivos, aumente `VERSAO` em `sw.js` (ex.: `portas-abertas-v2`)
para os celulares pegarem a versão nova.
