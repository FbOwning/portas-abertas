# Interface com abas embaixo (desenho)

**Data:** 12/12/2026 · **Esboços:** `docs/ideias/interface/esboco-a1.png`, `esboco-a2.png`

## Por quê
Depois de muitas atualizações, a tela principal virou uma rolagem só com 7 seções
(Pendências, Missões, Crescer, Equipe, Talentos, Resistências, Conquistas) e o menu ⚙︎
acumulou 9 botões + rede + estatísticas + backup. Evoluções exigem descer a tela e as
conquistas ficam no fim. Uso real relatado pelo dono do jogo: ao abrir, vai nas evoluções,
usa os 2 poderes e paga as pendências; quase nunca olha talentos, conquistas e equipe;
missões só quando tem.

**Sucesso:** o que se usa sempre fica na primeira tela sem rolar; o que é raro tem um lugar
fixo e avisa quando precisa de atenção.
**Fora do escopo:** mudar regras, números ou o visual da cena. Nenhum dado do save muda.
**Anti-objetivo:** esconder algo importante (pendência, crise, venda) atrás de uma aba.

## Abordagens consideradas
- **A) Abas fixas no rodapé (escolhida pelo dono).** Padrão de jogos de celular; tela Loja
  enxuta; lugar fixo para o raro. Custo: a lista completa de evoluções fica em outra aba
  (o botão rápido cobre a maioria das compras).
- B) Uma tela só com seções recolhíveis: menor mudança, mas continua comprida.
- C) Painel que sobe sobre a loja: nunca sai da loja, mas cobre a cena e é o mais difícil.

## O desenho
**Barra de abas** fixa no rodapé, sempre visível (respeita a área segura do iPhone):
🏪 Loja · ⬆️ Crescer · 👥 Equipe · ⭐ Progresso · ⚙︎ Ajustes. A aba atual fica destacada.

**Bolinhas de aviso:**
- ⬆️ Crescer: quando dá para pagar alguma evolução.
- ⭐ Progresso: estrela para gastar, missão (do dia ou da semana) pronta, conquista nova não vista.
- ⚙︎ Ajustes: novidade não lida.

**Topo fixo em todas as abas:** nome da loja, caixa, vendas/despesas por minuto (o mesmo
cabeçalho de hoje). O botão ⚙︎ do topo sai.

**🏪 Loja (aba inicial, sempre ao abrir o jogo):** cena, os 2 poderes, botão rápido,
evento ativo e encomenda (quando houver), meta + botão de vender, pendências. Se houver
missão cumprida, um cartão "✅ Missão pronta! Resgatar" que resgata ali mesmo.
**⬆️ Crescer:** a lista de evoluções de hoje.
**👥 Equipe:** contratações de hoje.
**⭐ Progresso:** missões (Hoje/Semana), talentos e estrelas, conquistas, resistências,
estatísticas e rede de lojas.
**⚙︎ Ajustes:** som, música, aparência, pet, nome da loja, novidades, tutorial, dúvidas, backup.

**Modo do botão rápido (pedido em 12/12):** um botão pequeno colado à direita do botão
rápido troca o modo a cada toque:
- **⭐ Melhor** (padrão, como hoje): a que mais rende pelo preço; esgotadas, a mais barata das outras.
- **💲 Mais barato:** a evolução de menor preço entre todas as disponíveis do ramo (incluindo
  Megafone e melhoria da peça), não importa o quanto rende.
O modo é preferência (`settings.rapidoModo`: `'melhor'` ou `'barato'`), fica salvo e continua
depois de vender a loja. Ao trocar, aparece um aviso curto ("Botão rápido: mais barato").
O botão de modo some junto com o botão rápido (crise, tudo no máximo).

**Continua igual:** janelas por cima (venda, crise, minigames, novidades) abrem em qualquer
aba; crise e venda continuam saltando por cima de tudo.

**Tutorial:** os passos apontam para os lugares novos; o passo de evoluções passa a mostrar
o botão rápido e a aba Crescer.

## Decisões deixadas para quem constrói
- Trocar de aba volta a rolagem ao topo da aba; a aba escolhida não é salva no save.
- Conquista "nova não vista": guardar a contagem vista em `settings` (preferência, não progresso).
- A janela "Menu" antiga deixa de existir; ações que abriam o menu (ex.: voltar de "Nome da
  loja") passam a ir para a aba Ajustes.
- Ícones dos botões e textos das abas podem ser ajustados para caber em telas de 320 px.
- Novidades nº 13 explicando as abas; FAQ atualizado; versão do cache.
