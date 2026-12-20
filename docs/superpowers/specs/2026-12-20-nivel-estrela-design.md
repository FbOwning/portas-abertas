# Nível ⭐ sem fim nas evoluções — desenho curto

**Por quê:** desde o ritmo novo das lojas (17/12) a meta cresce muito mais que o preço das evoluções.
Deixar tudo no máximo custa 251% da meta na 4ª loja, 80% na 7ª, 44% na 10ª e 36% na 13ª. Um jogador
contou que, na metade da meta, já tinha tudo no máximo e o dinheiro ficava parado. O dono quer um gasto
a mais, de preferência sem fim.

**Objetivo:** sempre existir uma compra que valha a pena até o fim de cada loja, sem as lojas voltarem a
ser rápidas demais. **Fora:** filiais, campanhas passageiras, mudar o preço das evoluções normais.
**Não pode:** acelerar o ritmo (simulador de 14 dias com no máximo +0,3 loja em relação a hoje); efeito
que passe de um limite (despesas negativas, frenesi que recarrega na hora, VIP 100%).

## Caminhos considerados
- **Nível ⭐ sem fim (escolhido pelo dono):** cada evolução continua depois do máximo, com efeito menor
  e preço subindo mais rápido. Simples de entender, usa o botão rápido e a aba Crescer como já são.
- Reformar filiais: renda permanente que se acumula; mexe mais no equilíbrio entre lojas.
- Campanhas passageiras: gasto repetível, mas não ajuda quem joga com o jogo fechado.
- Só encarecer as evoluções: resolve o dinheiro parado sem dar nada novo para fazer.

## Como fica
- Depois do nível máximo, a evolução mostra **⭐1, ⭐2, ⭐3...** sem limite (ex.: "Megafone ⭐2"). Zera na
  venda da loja, como os níveis normais. O nível fica em `s.upgrades[k]` (acima de `nivelMaximo` = ⭐).
- **Preço:** o primeiro ⭐ custa 2,2× o último nível normal, e cada ⭐ seguinte custa 2,2× o anterior.
- **Efeito de cada ⭐ = metade de um nível normal**, só nas partes que podem crescer sem limite
  (chamada do Claude; as outras param no máximo):
  - Estoque: +7,5% de vendas (a prateleira não cresce mais).
  - Divulgação: +10% de vendas e +7,5% de clientes.
  - Atendimento: clientes gastam +10% (VIP e problemas param no nível 10).
  - Contador: -4% de despesas (continua valendo o piso atual de 10% das despesas).
  - Loja online: +2,5% de vendas (as horas fora param no nível 8).
  - Megafone: frenesi +3 s (a recarga para no nível 5).
  - Evoluções das peças: metade do efeito por nível, respeitando os limites que já existem.
- Cartão na aba Crescer: selo ⭐ e a frase "⭐ Nível estrela: metade do efeito, sem limite". O botão rápido
  (⭐ melhor / 💲 barato) passa a considerar os níveis ⭐.
- Saves antigos continuam iguais (ninguém tem nível acima do máximo). O save aceita níveis ⭐.
- A conquista "Loja completa" e o resto que olha para "tudo no máximo" continuam olhando para o nível máximo normal.

## Equilíbrio
Rodar `node tools/simular.js 14 ...` antes e depois. Se o ritmo subir mais que 0,3 loja em 14 dias, ajustar
o efeito (para 40%) ou o multiplicador de preço (para 2,5×). Conferir que, na 10ª loja, o jogador do
simulador ainda compra ⭐ até perto da meta.

## Para quem constrói
Juntar as contas que hoje fazem `nivel(s, k) * efeito(k, prop)` num ajudante que some a parte normal
(até o máximo) e a parte ⭐ (efeito ⭐ por propriedade, no `config.js`). Testes: preço do ⭐, efeito do ⭐,
limites que não passam, compra acima do máximo, save com ⭐, venda zera. Versão 6.8 nas notas
(a Personalização, segurada, vira 6.9).

## Boosts (pedido do dono e do grupo em 20/12, entram junto na 6.8)
Compras de efeito passageiro, pagas com dinheiro. O preço é "minutos de vendas" da loja (`baseSalesPerMin × minutos`),
então vale em qualquer loja. Um de cada tipo por vez; tipos diferentes podem estar ligados juntos. Zeram ao vender a loja.
Não compra na crise nem falido. Seção "🚀 Boosts" no fim da aba Crescer (embaixo das evoluções, para não atrapalhar quem começa), com contagem regressiva enquanto ligado.
- 📣 **Panfletagem:** +50% de clientes e de vendas por 10 min. Custa 20 min de vendas.
- 💎 **Noite VIP:** chance de VIP em dobro (respeitando o teto de 90%) por 5 min. Custa 15 min de vendas.
- 🌙 **Turno da noite:** +3 h no limite de horas vendendo fora do jogo, só na próxima saída. Custa 30 min de vendas.
- 🛡️ **Seguro da loja:** nenhum problema novo por 30 min (o próximo problema é empurrado). Custa 25 min de vendas.
Chamadas do Claude: Panfletagem e Noite VIP acabam quando o jogador sai do jogo (são para quem está com ele aberto;
evita comprar e fechar para ganhar horas de bônus); o Turno da noite só é gasto numa saída que conta como "fora".
Ajuste do simulador (20/12): como a meta conta o que a loja fatura (gastar não atrasa a meta), boost comprado toda sessão
acelerava demais (14,0 → 17,9 lojas em 40 dias, a Noite VIP a mais forte). Ficou: cada compra do mesmo boost na loja deixa o
próximo **1,5× mais caro** (`boostPrecoSobe`, zera na venda). Com o robô comprando sempre que tem 2× o preço (`BOOST=1`):
14,0 lojas em 40 dias (igual), faturamento +35%, ~390 boosts por jogador.
