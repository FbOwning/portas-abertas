# Jogar com amigos + nome de jogador único (Atualização 7)

## Por quê
3º item da fila do dono. Até aqui cada um joga sozinho; o grupo de WhatsApp já compara lojas por print. O dono quer, junto,
um **nome de jogador único** ("pra cada um ser único e fica até melhor pra diferenciar na nuvem"). Hoje só 4 pessoas têm conta
na nuvem; o @nome e os amigos são também o convite para entrar nela.

## Decidido com o dono (21/12) — o desenho que ele aprovou
- **Nome de jogador** escolhido em ⚙️ Ajustes → ☁️ Nuvem, logo depois de entrar: 3 a 15 letras, números ou `_`, mostrado
  como `@nome`; maiúscula e minúscula contam igual; troca 1 vez por mês; palavrões bloqueados.
- **Adicionar amigo** digitando o `@nome`; ele recebe o pedido e aceita.
- **Lista de amigos**; tocar num amigo abre a loja dele em modo visita: ramo, nome da loja, lojas vendidas, título e a
  personalização do dono e da loja.
- **Presente por dia:** 1 por amigo por dia; vale minutos de vendas **da loja de quem recebe** (não dá para passar dinheiro
  de um save para outro).
- **Ranking entre amigos:** lojas vendidas e faturamento total.
- **Depois (fora desta):** empréstimo entre amigos com juros.

## Objetivos / não objetivos / anti-objetivos
- Objetivo: ver e cutucar os amigos sem sair do jogo; o @nome identifica cada um na nuvem.
- Não é: chat, busca de desconhecidos, ranking geral de todos, troca de dinheiro ou de itens.
- Anti-objetivos: alguém ver o e-mail de outro; alguém ver a loja de quem não é amigo; presente virar fábrica de dinheiro;
  o jogo travar ou perder o save sem internet (amigos são extra: sem conexão, a seção diz "sem conexão" e o resto segue).

## Abordagens consideradas
1. **Tudo no Supabase com tabelas + RLS + funções `security definer` (escolhida).** O banco garante as regras (nome único,
   1 presente por dia, só amigo vê a vitrine); o jogo só chama funções. Já temos o projeto, o login e o token para aplicar o SQL.
2. Ler e escrever direto nas tabelas com RLS, sem funções: menos SQL, mas regras como "1 por dia" e "só aceitar pedido feito
   para mim" ficam frágeis e o cliente poderia pular etapas.
3. Guardar amigos dentro do save (JSON): sem servidor novo, mas não há como um ver o outro nem garantir nome único.

## Como funciona (✱ = chamada do Claude)
### Servidor (`docs/nuvem/amigos.sql`, aplicado pelo Claude com o token)
- `perfis` (1 por conta): `user_id` (pk, cascata da conta), `nome` (único, minúsculo, `^[a-z0-9_]{3,15}$`), `nome_mudado_em`,
  `vitrine jsonb` (≤ 8 KB: ramo, nomeLoja, run, wins, totalEarned, título, visual do dono e da loja, versão), `vitrine_em`.
  O jogo escreve o próprio perfil por função; ninguém lê a tabela direto.
- `amizades`: (`de`, `para`, `status` pendente|aceita, `criado_em`), um par por dupla. ✱ Até 50 amigos e 20 pedidos pendentes.
- `presentes`: (`de`, `para`, `dia` date no horário de Brasília, `resgatado_em`), único por (de, para, dia).
- Funções (todas exigem login; `security definer`, `search_path = ''`):
  `definir_nome(nome)` (formato, palavrão, ocupado, 30 dias desde a última troca — a 1ª escolha é livre),
  `meu_perfil()`, `atualizar_vitrine(jsonb)`, `pedir_amizade(nome)` (se o outro já pediu para mim, vira aceita),
  `responder_pedido(de, aceitar bool)`, `desfazer_amizade(outro)`, `meus_amigos()` (amigos aceitos com nome + vitrine +
  se já mandei presente hoje; pedidos recebidos e enviados só com nome), `enviar_presente(para)` (só amigo aceito, 1 por dia),
  `resgatar_presentes()` (marca os não resgatados e devolve a lista de @nomes).
- ✱ Lista de palavrões curta em PT-BR dentro de `definir_nome` (contém → recusa); o dono pode renomear alguém pelo SQL.
- `apagar_minha_conta()` já apaga a conta; as tabelas novas vão em cascata.

### Jogo
- `amigos.js` (novo, como o `nuvem.js`): fala com as funções, guarda em memória a última lista, nunca bloqueia o jogo.
  Sobe a vitrine junto com cada envio do save à nuvem.
- Nome: depois de entrar na nuvem sem @nome, o cartão da nuvem pede "Escolha seu @nome" (campo + checagem ao vivo de
  formato; ocupado/palavrão/30 dias respondidos pelo servidor). Aparece no cartão da nuvem e no topo da seção de amigos.
- ✱ Lugar: seção **🤝 Amigos** no topo da aba ⭐ Progresso (6 abas não cabem em 320 px). Sem conta: convite "Entre na nuvem
  e escolha seu @nome para jogar com amigos" com botão para o cartão da nuvem.
- Seção: campo "Adicionar @nome", pedidos recebidos (Aceitar / Recusar), lista de amigos (ícone do ramo, @nome, título,
  lojas vendidas, botão 🎁), ranking (2 abas: 🏪 Lojas vendidas / 💰 Faturamento, você incluído e destacado).
- Visita: janela com o dono desenhado (`Cena.svgDono` com o visual dele), a prévia da loja (letreiro com o nome da loja,
  itens) e os números. Botão "Desfazer amizade" discreto no fim.
- Presente: ✱ cada presente recebido vale **10 min de vendas** da loja atual (`baseSalesPerMin × 10`); ✱ no máximo **5 por dia
  contam** (o resto chega como "abraço"). Resgate ao abrir o jogo/aba: aviso "🎁 @fulano te mandou um presente: +R$ X".
- Bolinha vermelha na Progresso quando houver pedido de amizade ou presente para resgatar (entra no quadro 🔴 Novidade aqui).
- Privacidade (`privacidade.html`): o @nome e a vitrine aparecem só para quem você aceitou como amigo; o @nome pode ser
  digitado por qualquer um para te mandar pedido. E-mail nunca aparece.

## Restrições
- Só URL + chave anon no repositório; SQL aplicado pela API de gerenciamento; nada de service_role.
- Sem internet: a seção mostra o último estado e "sem conexão"; presente e pedido só com conexão.
- Testes: funções SQL testadas no projeto real com 2 contas de teste criadas e apagadas pelo Claude (via SQL, sem e-mail);
  `amigos.js` testado com repositório falso (como `nuvem.js`); tela no Playwright com servidor falso.

## Deixado para o construtor
Textos exatos, ícones, ordem dos itens na seção, nome da versão (7.0, atualização grande), novidade e FAQ.
