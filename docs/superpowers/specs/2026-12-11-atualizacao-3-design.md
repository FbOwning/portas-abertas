# Atualização 3: pets, missões semanais, ajustes rápidos e 2 ramos novos (desenho)

Data: 11/12/2026. Aprovado em conversa com o dono do jogo, uma decisão por vez.

## Por que

- O formulário do alfa pediu missões semanais (3 de 4), ramos novos (4 de 4) e reclamou do gato ("To puto é com
  esse gato andando pela minha loja").
- O dono quer premiar quem jogou o alfa com algo único: um pet exclusivo com bônus "muito maneiro".
- Hoje a venda da loja acontece sem confirmação (um toque errado vende a loja).

## Entregas (abordagem escolhida: B, duas entregas)

- **3a:** pets domésticos com nome, pet exclusivo do alfa (Faísca), missões semanais e ajustes rápidos.
- **3b:** Sorveteria e Pet shop, com peças, cenas e fila de liberação nova.

Abordagens consideradas:
- **A) Uma entrega só.** Uma publicação, mas a maior até agora: demora mais, revisão enorme, um problema segura tudo.
- **B) Duas entregas (escolhida).** A 3a sai antes e começa a marcar o pessoal do alfa mais cedo; cada parte é
  testada sozinha; o pet da loja já existe quando o Pet shop chegar. Custo: duas publicações e duas mensagens.

Nas duas, os ramos novos usam o molde de peça da Atualização 2, e o Faísca entra como uma "segunda peça" que
vale em todos os ramos (toque, brilho e aviso já existem).

## Objetivos, não-objetivos e anti-objetivos

- **Objetivos:** dar escolha de pet (inclusive nenhum); premiar o alfa; dar um objetivo semanal; evitar venda
  sem querer; dar conforto visual (escuro, letra maior, menos animação); 2 ramos que os jogadores vejam logo.
- **Não-objetivos:** progresso das conquistas (vai para a Atualização 4, que refaz as conquistas); pets especiais
  com bônus além do Faísca (Atualização 4); visitar filiais.
- **Anti-objetivos:** o Faísca não pode deixar quem jogou o alfa muito à frente (ganho total ~5–10%); nenhuma
  loja passa de 2 dias para o jogador comum; quem não toca em nada vende igual a hoje; saves antigos abrem sem
  perder nada.

## 3a — decidido

### Pets domésticos (só visuais, sem bônus)
- Menu ⚙︎ → "Pet da loja". Vale para todos os ramos; troca quando quiser.
- Opções: 🐱 gato (o de hoje, dorme na prateleira), 🐶 cachorro (deita na porta, abana o rabo quando entra
  cliente), 🦜 papagaio (no poleiro, às vezes fala "Bem-vindo!"), 🐰 coelho (pula pelo chão), 🐠 aquário (no
  balcão), 🚫 sem pet.
- Saves antigos continuam com o gato.
- **Nome do pet:** renomear com sugestões e dado 🎲, como o nome da loja. Nomes combinam com o bicho (gato
  "Mingau", "Frajola"; cachorro "Bolinha", "Thor"; papagaio "Louro", "Zé"…). Muitas combinações por bicho.

### Pet exclusivo do alfa: Faísca 🐉
- Filhote de dragão azul, original nosso (não o do Yu-Gi-Oh). Voa pela loja e solta faíscas. Nome renomeável.
- Aparece como mais uma opção de pet, só para quem é do alfa. Escolher outro pet desliga o bônus dele.
- **Bônus (opção C, os dois):**
  - **Sorte que se toca:** a cada 3–4 minutos ele brilha; tocar traz um *cliente dourado*, que gasta como ~3 VIPs.
    Vale em todos os ramos, além da peça do ramo. Só com o jogo aberto.
  - **Guardião:** 1 vez por dia, quando um problema chegaria, o Faísca espanta: "🐉 O Faísca espantou o fiscal!".
  - Ganho total calibrado no simulador para ~5–10%.
- **Quem é do alfa:** ainda sem data de encerramento. Até o dono passar a data, todo save que abrir com a 3a é
  marcado como alfa. Quando a data for configurada, ninguém mais é marcado; quem já foi marcado não perde.
  Risco aceito: o dono não divulga o jogo para fora do grupo antes de passar a data.

### Missões semanais (opção C)
- 3 por semana; a semana renova na segunda-feira pelo relógio do celular.
- Maiores que as diárias, por exemplo: venda 1 loja, cumpra 3 encomendas, atenda 50 VIPs, use 10 poderes de peça,
  faça 15 Frenesis.
- Prêmio: cada uma paga ~2 horas de vendas; fechar as 3 dá 1 ⭐.
- Na mesma tela das diárias, aba "Semana".

### Ajustes rápidos
- **Novidades no menu:** todas as janelas de novidades guardadas; pontinho quando há algo não lido.
- **Confirmação ao vender:** "Vender a [nome] e abrir uma loja nova?".
- **Modo escuro:** menus e painel; a cena não muda (já tem céu da noite).
- **Letra maior:** texto do painel e dos menus.
- **Menos animação:** desliga balanços, piscadas e confetes.

## 3b — decidido

### 🍦 Sorveteria: "Calor da tarde"
- Muitos clientes e baratos (como a Padaria). Pico das 12h às 17h (relógio do celular). Na Chuva perde mais
  clientes que os outros ramos.
- Peça: Balcão de sabores. Toque "Cobertura extra!" → próximos 3 clientes gastam mais. Poder: "Dia de calor" (mais
  clientes por 1 min). Melhoria: "Freezer maior".

### 🐾 Pet shop: "Banho e tosa"
- Poucos clientes e caros (como a Oficina).
- Peça: Banheira de banho e tosa. Toque "Banho pronto!" → o banho entra no caixa na hora (venda sem cliente, como a
  moto). Poder: "Feira de adoção" (mais clientes por 1 min). Melhoria: "Secador potente" (banhos mais frequentes).
- O pet da loja aparece também na cena do Pet shop.

### Fila de liberação
| Lojas vendidas | Libera |
|---|---|
| 0 | Lojinha |
| 1 | Padaria e Mercadinho |
| 2 | Oficina e 🍦 Sorveteria (nova) |
| 3 | Salão e 🐾 Pet shop (novo) |
| 4 | Pizzaria |
| 5 | Farmácia |
| 6 | Loja de roupas |

## Restrições

- JS puro, sem dependências; motor em `engine.js` é dono do dinheiro; números em `config.js`.
- Textos em português; FAQ e novidades atualizados; versão do cache sobe em cada entrega.
- Testes automáticos (`npm test`) e simulador para os números.

## Decisões do construtor (minhas, para o dono conferir)

1. **Cliente dourado:** é um VIP com gasto ×3 do VIP; conta como VIP (encomenda vale 3, conquista de VIP).
2. **Guardião:** o problema espantado não chega a existir (não cobra nem conta como resolvido). O dia do guardião
   segue a data local, como o bônus diário. Na crise ele não atua (já não há problemas novos).
3. **Semana:** chave = data da segunda-feira local. Prêmio das semanais em minutos de vendas (~120 min cada), a
   estrela vai para `starsBonus` (some às estrelas de venda). A semanal "venda 1 loja" conta vendas feitas na semana.
4. **Marcação do alfa:** `config.alfa.ate = null` (sem data). Ao abrir, se `ate` é nulo ou a data local ≤ `ate`,
   marca `s.alfa = true` (persistente, sobrevive à venda da loja).
5. **Preferências (escuro, letra, animação, pet, nome do pet)** ficam em `s.settings` e sobrevivem à venda.
6. **Novidades no menu:** a lista mostra os cartões de novidades da mais nova para a mais antiga; o pontinho
   aparece quando `settings.novidades < NOVIDADES`.
7. **Números exatos** (intervalo do brilho, gasto do dourado, multiplicadores dos ramos, pico da Sorveteria,
   prêmio das semanais) saem do simulador.
