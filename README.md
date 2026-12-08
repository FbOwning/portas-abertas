# Portas Abertas

Jogo idle em português: você abre uma loja e precisa mantê-la aberta.
Web app instalável na tela inicial do iPhone, funciona sem internet.

## Arquivos

| Arquivo | Para quê |
| --- | --- |
| `config.js` | **Todos os números do jogo.** Ajuste aqui. |
| `engine.js` | Regras (tempo fora, problemas, crise, falência, recomeço). |
| `ui.js`, `index.html`, `style.css` | Tela. |
| `sound.js` | Sons gerados na hora (liga/desliga no menu). |
| `scene.js` | Lojinha animada: equipe, clientes, letreiro com o nome, janela com o céu da hora real, gente passando na rua, porta que abre, gato, quadro de encomendas e efeitos. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalação e modo offline. |
| `tests/` | Testes das regras: `npm test` (precisa de Node 18+). |
| `tools/simular.js` | Jogador robô para conferir o ritmo: `node tools/simular.js 14 20` (dias, jogadores). Com `PERFIL=gastador` simula quem não guarda reserva. |

## Regras desta versão

- A loja vende e gasta sozinha; fora do jogo rende por até 8 horas.
- Problemas chegam a cada 25–50 min. Fora do jogo acumulam até 3. Com você
  presente e 3 pendentes, o próximo faz o mais antigo ser cobrado sozinho.
- Cada pendência corta 10% das vendas.
- Cada punição sofrida dá 10% de resistência àquele tipo (máximo 50%), para sempre.
- Com o jogo aberto, clientes entram (6/min, +15% por nível de Divulgação) e cada um
  paga de verdade R$ 1,50–4,00 (+20% por nível de Atendimento). 4% de chance de VIP
  (+1% por nível de Atendimento), que gasta 15x a 30x.
- Frenesi de vendas (botão ⚡): 30s com 2,5x clientes gastando +30%; recarrega em 5 min.
  Megafone aumenta a duração e encurta a recarga.
- Evoluções: Estoque, Divulgação, Atendimento, Contador (despesas), Loja online
  (+1h de rendimento fora por nível) e Megafone (frenesi).
- Meta por loja: faturar R$ 25.000 (x1,7 a cada loja vendida). Batida a meta, dá para
  vender a loja: +2 estrelas e abre uma loja nova.
- Árvore de talentos: estrelas compram talentos permanentes em 3 ramos (Vendas, Gestão,
  Habilidade). Dá para refazer de graça. Talentos de começo (caixa e estoque) valem na
  hora em que você compra, uma vez por loja.
- Nome da loja: escolhido depois do tutorial, aparece no letreiro e passa para as
  próximas lojas. Trocar pelo menu ⚙︎.
- Encomendas (com o jogo aberto): um cliente pede N compras em 2min30; VIP conta 3.
  Aceite, atenda a tempo e ganhe ~25 min de vendas. Recusar ou perder não custa nada.
- Tutorial na primeira vez; estatísticas e som no menu (⚙︎).
- Missões do dia (3 por dia) e presente por dias seguidos (cresce até o 7º dia).
- Eventos aleatórios com o jogo aberto: chuva, feriado, influenciador e promoção do fornecedor.
- Equipe: Caixa ágil, Vendedora e Estoquista (custam para contratar e têm salário).
- Loja viva: cada funcionário faz a sua função na cena (Caixa cobra, Vendedora recebe na
  porta, Estoquista repõe). A prateleira esvazia a cada venda; vazia, o cliente vai embora.
  O Estoquista repõe da metade para baixo; sem ele, o dono repõe quando está quase acabando.
  Toque na prateleira para repor 1 item.
- Ramos: Lojinha, Padaria, Oficina, Salão, Pizzaria e Farmácia, liberados vendendo lojas;
  cada um com clientes, gastos e visual próprios. A Pizzaria lota à noite (18h–0h, pela hora
  do celular, com o jogo aberto) e a Farmácia tem menos problemas, mas frenesi mais fraco.
- 13 conquistas, cada uma com um bônus permanente.
- Minigames para cada problema: negociar boleto (toque no centro), cobrar o cliente
  (toques rápidos) e mostrar os papéis ao fiscal. Evento "Entrega": arrumar o estoque.
- Caixa em zero ou menos = crise: a loja para e você escolhe até 3 de 5 saídas; algumas
  cobram um preço depois (parcelas, menos estoque, clientes gastando menos).
  Se o caixa não voltar ao positivo, a loja quebra. A falência só acontece com
  você presente: fora do jogo a loja no máximo entra em crise e espera.
- No recomeço você mantém nome, estrelas, talentos, resistências e conquistas.

## Publicar uma atualização

Depois de mudar arquivos, aumente `VERSAO` em `sw.js` (ex.: `portas-abertas-v2`)
para os celulares pegarem a versão nova.
