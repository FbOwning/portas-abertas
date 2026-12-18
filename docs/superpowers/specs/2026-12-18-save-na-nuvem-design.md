# Save na nuvem (Fase 1 do servidor) — desenho

Data: 18/12/2026. Aprovado em conversa com o dono do jogo (as decisões dele estão marcadas como **decidido**;
o resto é proposta do Claude que ele aprovou na leitura do resumo, ou escolha do Claude marcada como **escolha do construtor**).

## Por que

Em 18/12 o dono removeu o ícone do jogo da tela inicial do iPhone e perdeu todo o progresso: no iPhone, o app da
tela inicial guarda os dados só nele e o sistema apaga tudo junto com o ícone. O mesmo acontece ao limpar o navegador,
ao trocar de celular e (no Safari, sem ícone) depois de uns 7 dias sem abrir o jogo. Hoje a única proteção é o backup
manual, que quase ninguém faz.

Objetivos:
1. Ninguém mais perder progresso: o save vai para a nuvem sozinho e volta com um login.
2. Ser a base do servidor: contas e banco que o multiplayer (amigos, presentes, ranking, empréstimos) vai usar depois.
3. Bônus (**decidido**): ler os saves da nuvem para equilibrar o jogo, sem depender de cada um colar o save na enquete.

Não objetivos (ficam para depois): amigos, ranking, login com Google/Apple, proteção contra trapaça, sincronizar em
tempo real entre dois aparelhos abertos ao mesmo tempo.

Antiobjetivos (seria um fracasso mesmo funcionando):
- O jogo travar, ficar lento ou deixar de funcionar sem internet por causa da nuvem.
- Um save mais novo ser apagado por um mais velho sem o jogador escolher.
- Obrigar a criar conta para jogar.
- Insistir no convite (mais de dois avisos na vida do jogador).

## Como o jogador vê

### Login (**decidido**: código por e-mail)
Código de 6 números enviado por e-mail e digitado dentro do jogo. Motivo: no iPhone, com o jogo na tela inicial,
login com Google e "link mágico" abrem no Safari e a sessão não volta para o jogo; o código digitado funciona em
qualquer aparelho.

Depois do primeiro login o jogo fica conectado sozinho (a sessão se renova a cada abertura e não expira). O código só é
pedido de novo em aparelho novo ou depois que algo apagar os dados do jogo — e aí o progresso volta da nuvem.

A conta é **opcional** (**decidido**): sem conta, o jogo funciona como hoje.

### Cartão "☁️ Salvar na nuvem" em ⚙️ Ajustes (acima do 💾 Backup)

```
Sem conta:   E-mail [__________]  [Enviar código]
             ☐ Li e aceito a política de privacidade (link)
Código:      Digite o código que chegou em fulano@gmail.com  [______]  [Entrar]
             Não chegou? Veja o spam · Reenviar (depois de 60 s) · Trocar e-mail
Com conta:   ✅ Salvo na nuvem há 2 min · fu***@gmail.com
             [Salvar agora]  [Sair]  [Apagar minha conta]
Sem internet: ⏳ Vai salvar quando a internet voltar
```
- "Enviar código" só habilita com e-mail válido e a caixa de aceite marcada.
- "Sair" pergunta antes ("o progresso continua neste aparelho e na nuvem").
- "Apagar minha conta" pede confirmação digitando APAGAR; apaga e-mail e save da nuvem; o jogo continua no aparelho.
- E-mail mascarado no cartão (**escolha do construtor**).

### Quando o save sobe
- A cada 2 minutos, se algo mudou desde a última subida.
- Ao fechar o jogo / trocar de app (`visibilitychange` para oculto e `pagehide`).
- Ao vender uma loja (logo depois do recomeço).
- Botão "Salvar agora".
Sem internet ou com erro, o save fica marcado como pendente e sobe na próxima chance (também no evento `online`).
Nenhuma ação do jogo espera a nuvem.

### Dois saves diferentes
Ao entrar (login) ou ao abrir o jogo já conectado, o jogo compara o save do aparelho com o da nuvem:

| Situação | O que acontece |
|---|---|
| Nuvem vazia | Sobe o save do aparelho. |
| Aparelho com jogo novo (1ª loja e menos de R$ 5 mil ganhos no total) e nuvem com save | Traz o da nuvem sem perguntar ("☁️ Progresso trazido da nuvem"). |
| Aparelho sem mudanças desde a última sincronia e nuvem mais nova | Traz o da nuvem sem perguntar (o jogador jogou em outro aparelho). |
| Nuvem igual à última vista por este aparelho | Nada a decidir; sobe normalmente. |
| Os dois mudaram (ou primeiro login com progresso nos dois lados) | Pergunta, mostrando os dois lado a lado. |

```
Aqui neste celular       Na nuvem
Padaria · loja nº 2      Pizzaria · loja nº 9
R$ 1.200                 R$ 380 mil
agora                    ontem 22:10
[Ficar com este]         [Ficar com este]
```
O save que fica de fora não some: vira a "reserva" (guardada no aparelho e na nuvem), recuperável uma vez em
Ajustes → 💾 Backup → "Recuperar o save que ficou de fora". Nunca se sobrescreve um save mais novo sem o jogador escolher.

Durante a subida, se a nuvem mudou desde a última vez que este aparelho a viu (outro aparelho subiu no meio), a subida
é recusada e a mesma pergunta aparece.

### Convite (aprovado)
- Para quem já joga: um aviso na janela de novidades desta versão.
- Para quem é novo: um aviso único depois da 1ª venda de loja.
- Nada mais depois disso.

### LGPD (aprovado)
- Página `privacidade.html` (no mesmo estilo de `notas.html`, funciona sem internet), linkada no cartão e em Ajustes.
  Diz, em linguagem simples: quais dados (e-mail, save — que inclui os contadores de uso —, um identificador aleatório
  do aparelho), para quê (guardar e devolver o progresso; equilibrar o jogo com os números de todos), onde (Supabase,
  servidor em São Paulo), por quanto tempo (até a pessoa apagar a conta), como apagar (botão no jogo) e o contato **portasabertasidle@gmail.com** (**decidido**, e-mail do jogo).
  Menores de 12 anos só com autorização dos pais (**escolha do construtor**, texto).
- Caixa de aceite antes de enviar o código; data do aceite guardada junto do save.
- Botão "Apagar minha conta".
- Nada de dados pessoais no save (já é assim).

## Como é feito

### Abordagens consideradas
- **A. Supabase com a biblioteca oficial (escolhida, decidido).** Login por código, banco Postgres com regras por
  usuário, renovação de sessão pronta e tempo real para o multiplayer depois. Custo: ~100 KB a mais, baixados uma vez.
- B. Supabase falando direto com a API, sem biblioteca. Menor, mas refaz à mão a renovação de sessão e os erros; a
  biblioteca entraria de qualquer jeito no multiplayer. Descartada.
- Firebase: login por e-mail só com link (falha no iPhone). Descartado.
- Servidor próprio (ex.: Cloudflare Workers): mais trabalho para montar, manter e mandar e-mails. Descartado.

### Peças
- `lib/supabase.js`: a build UMD de `@supabase/supabase-js` (versão fixa, baixada do npm), servida pelo próprio jogo e
  incluída no cache do `sw.js`. Carregada antes de `ui.js`.
- `config.js` → `nuvem: { url: '', chave: '', intervaloMin: 2, jogoNovoAte: 5000 }`. URL e chave pública ("anon") do
  projeto; são públicas por natureza (a segurança vem das regras do banco). Com `url` vazia o cartão não aparece e nada
  muda no jogo.
- `nuvem.js` (novo): toda a lógica de sincronia, separada da tela, com o cliente do Supabase injetado para dar para
  testar com um cliente falso. Funções puras testáveis: `decidir(local, metaLocal, nuvem)` → `subir | trazer | perguntar
  | nada`, `resumo(save)` (ramo, loja, dinheiro para a tela de escolha), `jogoNovo(save)`.
- `ui.js`: cartão em Ajustes, tela de escolha, convites, ganchos de subida (intervalo, ocultar, vender loja).
- Metadados de sincronia fora do save, em `localStorage['portas-abertas-nuvem']`: `{ aparelho (id aleatório),
  versaoVista (atualizado_em da nuvem na última sincronia), pendente, ultimoEnvio, reserva? }`.
  A sessão fica na chave da própria biblioteca.

### Banco (arquivo `docs/nuvem/supabase.sql`, colado pelo dono no editor SQL do Supabase)
```sql
create table public.saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save text not null,              -- o mesmo código do backup ("EMPREENDEDOR1:...")
  reserva text,                    -- o save que ficou de fora na última escolha
  ramo text, loja int, dinheiro double precision,   -- resumo para a tela de escolha e para análise
  versao_jogo text, aparelho text,
  aceite_privacidade timestamptz,
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);
alter table public.saves enable row level security;
-- cada um só vê e mexe na própria linha
create policy "ler o meu"    on public.saves for select using (auth.uid() = user_id);
create policy "criar o meu"  on public.saves for insert with check (auth.uid() = user_id);
create policy "mudar o meu"  on public.saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- apagar a conta (e o save, em cascata)
create function public.apagar_minha_conta() returns void language sql security definer set search_path = '' as
  $$ delete from auth.users where id = auth.uid(); $$;
```
- Subida com checagem de versão: `update saves set ..., atualizado_em = now() where user_id = uid and atualizado_em =
  versaoVista returning atualizado_em`. Zero linhas → alguém subiu antes → buscar e decidir. Primeira vez: `insert`.
- Tamanho: o save tem dezenas de KB; sem limite especial na Fase 1. Se passar de 500 KB, não sobe e avisa (guarda).

### Leitura dos saves para equilibrar
O dono roda no editor SQL do Supabase uma consulta pronta (em `docs/nuvem/supabase.sql`) que exporta
`save, ramo, loja, versao_jogo, atualizado_em` sem o e-mail, baixa o CSV e o Claude roda
`node tools/analisar-saves.js saves.csv` (o analisador passa a aceitar esse CSV além do CSV do Forms).
Nenhuma chave secreta do Supabase entra no repositório ou nesta sessão.

### O que o dono faz (passo a passo será entregue junto do plano)
1. Criar conta grátis no Supabase e um projeto na região **São Paulo (sa-east-1)**.
2. Colar `docs/nuvem/supabase.sql` no editor SQL.
3. Em Authentication: ativar e-mail com código (OTP de 6 dígitos), trocar o modelo do e-mail para mostrar o código
   (`{{ .Token }}`) em português (texto pronto no plano).
4. Configurar o envio de e-mails por SMTP (sugestão: Brevo, grátis até 300 por dia, remetente = um e-mail dele);
   o envio padrão do Supabase só serve para testes (poucos e-mails por hora).
5. Passar a URL do projeto e a chave pública "anon" (as duas são públicas). Contato da política: portasabertasidle@gmail.com.
6. Liberar o endereço do projeto (`<id>.supabase.co`) na rede desta sessão, para os testes de verdade.

### Testes
- Unitários (`tests/nuvem.test.js`): `decidir` em todos os casos da tabela, `jogoNovo`, `resumo`, a subida com checagem
  de versão usando um cliente falso (sucesso, conflito, sem internet, erro), metadados e reserva.
- Navegador (Playwright) com cliente falso: cartão nos três estados, tela de escolha, convite, nada quebra sem `url`.
- Ponta a ponta com o projeto real, quando o dono liberar o host: login com código (o dono lê o código e digita, ou
  usamos um e-mail de teste), subida, trazer em "outro aparelho" (outro contexto do navegador), apagar conta.
- Sem internet: o jogo continua normal e a subida fica pendente.

### Versão
Atualização grande → `notas.js` 6.0 "Save na nuvem"; `NOVIDADES` 27 com o convite; cache do `sw.js` sobe e inclui
`lib/supabase.js`, `nuvem.js` e `privacidade.html`.

## Deixado para o construtor
- Texto exato dos avisos e da política (português simples, tom do jogo).
- Visual do cartão e da tela de escolha (seguir os cartões de Ajustes e o modo escuro).
- Como mostrar "há 2 min" e os estados de carregamento.
