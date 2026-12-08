# Loja viva: funcionários em ação + peças de cada ramo (desenho)

Status: aguardando aprovação do dono do jogo (08/12/2026).

## Por quê
Os funcionários ficam parados e todos os ramos usam o mesmo cenário (só muda a pintura).
O dono do jogo quer que cada um faça a sua função de forma visível e que cada ramo tenha
uma peça marcante e viva. Tudo isso deve **mexer no jogo** (como a prateleira vazia), dando
sentido a contratar cada funcionário, mas sem punir quem está com o jogo fechado.

## Objetivos
- Caminho do cliente visível: porta → prateleira (ou estação do ramo) → caixa → saída.
- Cada função com tarefa própria e balões de fala.
- Prateleira que esvazia e é reposta, com efeito leve nas vendas.
- (Entrega 2) uma peça viva por ramo, com uma etapa de serviço que também tem efeito leve.

## Não-objetivos
- Nada muda com o jogo fechado: offline a loja conta como abastecida e atendida.
- Não muda a economia base (metas, preços, salários); só perdas pequenas com o jogo aberto.
- Sem novos funcionários contratáveis: os 3 atuais (Caixa, Vendedor, Estoquista) só mudam de
  nome/roupa por ramo.

## Anti-objetivos (seria fracasso mesmo funcionando)
- Cena poluída ou travando no celular (muitos balões, muita gente).
- Atendimento visivelmente mais lento que hoje (a cena deve atender o mesmo tanto por minuto
  quando a loja está bem servida).
- Jogador sentir que "perde dinheiro à toa": toda perda precisa ter causa visível e solução
  (contratar ou tocar).

## Abordagens
- **Escolhida: duas entregas.** Entrega 1 = funcionários em ação + prateleira + caminho novo
  do cliente para todos os ramos. Entrega 2 = as 6 peças vivas por cima desse caminho.
  Entregas menores, mais fáceis de equilibrar, e os amigos recebem novidade antes.
- Descartada: tudo de uma vez (mais espera e mais risco).
- Descartada: ramo por ramo (refazer o código dos funcionários várias vezes).

## Entrega 1 (aprovada nas conversas, valores finais são calibração)
**Caminho do cliente:** porta (Vendedor recebe com balão; VIP "Seja muito bem-vindo!") →
prateleira (pega 1 produto, que some da prateleira) → caixa (Caixa parado cobra: "Débito ou
crédito?", plim + moedinha) → sai com sacola.

**Prateleira (regra no motor, testada):**
- Capacidade 10 + 2 por nível de Estoque (decisão do construtor: o desenho dizia "+ por nível").
- Cada compra com o jogo aberto tira 1 item.
- Cheia até 4 itens: nada muda. De 3 a 1: ~1 em 4 clientes vai embora sem comprar
  ("Não tem o que eu queria…"). Vazia: ninguém compra ("Ih, acabou!").
- Jogo fechado (offline) ou volta depois de fora: prateleira cheia.
- Reposição: Estoquista repõe sozinho a partir da metade (1 item a cada ~1,2 s, caixa 📦,
  pop, "Repondo!"); sem Estoquista, o dono repõe a partir de 3 itens, mais devagar (~1 a cada
  3 s); o jogador pode tocar na prateleira: +1 item por toque, sempre.
- Calibrar no simulador: sem Estoquista e sem tocar, perder 5–10% das vendas com o jogo
  aberto; com Estoquista, ~0%.

**Dono:** sem equipe faz tudo correndo (recebe, repõe, cobra); cada contratação tira uma tarefa;
com equipe completa supervisiona/passeia.

**Balões:** frases curtas por função, sorteadas; cada pessoa fala no máximo 1 vez a cada ~5 s;
no máximo 2 balões na tela; frases de frenesi ("Calma, gente!", "Um de cada vez!").

**Técnico:** a prateleira vive no motor (`s.prateleira`), com testes antes do código; migração
de save (começa cheia); o simulador modela compras, desistências, reposição e toques.
A cena deve continuar atendendo o mesmo tanto por minuto (conferir a vazão; se o caminho maior
derrubar, acelerar a caminhada).

## Entrega 2: peças vivas (cada ramo com uma estação de serviço)
O cliente passa por uma estação antes do caixa. Quem opera a estação é um dos 3 funcionários
(com nome/roupa do ramo); sem ele, o dono opera mais devagar. Se a fila da estação esperar
demais, alguns clientes impacientes vão embora (efeito leve, só com o jogo aberto).

| Ramo | Peça | Etapa | Operador |
|---|---|---|---|
| Lojinha | Freezer de sorvete | às vezes pega sorvete (porta abre, fumacinha) | Estoquista repõe o freezer |
| Padaria | Vitrine de vidro + forno de lastro | fornada sai e enche a vitrine | Estoquista (padeiro) |
| Oficina | Bancada de ferramentas + pneus | peça é consertada (faíscas) | Vendedor (mecânico) |
| Salão | Cadeira com espelho + lavatório | senta e corta (às vezes lava antes) | Vendedor (cabeleireira) |
| Pizzaria | Balcão de mármore + forno a lenha | pizza entra no forno e sai na caixa | Estoquista (pizzaiolo) |
| Farmácia | Balcão de vidro + prateleiras altas | entrega receita, recebe remédio | Vendedor (farmacêutico) |

- Frases por ramo ("Corte ou escova?", "Calabresa saindo!", "Tem receita?").
- Nos ramos de serviço (Oficina, Salão) a prateleira representa peças/produtos de beleza.
- As peças ocupam o lugar de elementos atuais (janela, cartazes ou parte da prateleira) para
  caber no celular.
- Calibração no mesmo alvo: sem o operador, 5–10% de perda com o jogo aberto; com ele, ~0%.

## O que fica para o construtor
- Tempos exatos, chances e capacidade final (calibrar no simulador dentro dos alvos acima).
- Posições e desenho das peças na cena (respeitando o espaço do celular).
- Listas de frases.

## Processo
Testes antes do código; simulador; Playwright no iPhone 13; code-review antes de publicar;
publicar no main só com ok do dono. Cada entrega tem o seu plano.
