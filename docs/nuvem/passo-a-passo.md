# Save na nuvem — passo a passo do dono

Tudo aqui é feito no navegador, uma vez só. Leva uns 20 minutos. Nenhuma senha ou chave secreta vai para o Claude:
ele só precisa da **URL do projeto** e da **chave pública "anon"**, que são feitas para ficar dentro do jogo.

## 1. Criar o projeto no Supabase
1. Entre em supabase.com e crie a conta (pode ser com o GitHub ou com o e-mail portasabertasidle@gmail.com).
2. **New project** → nome `portas-abertas` → crie uma senha forte para o banco e guarde (o Claude não precisa dela).
3. **Region: South America (São Paulo)** — é onde ficam os dados, e é o que a política de privacidade diz.
4. Plano **Free**.

## 2. Criar a tabela
1. Menu da esquerda → **SQL Editor** → **New query**.
2. Copie todo o arquivo `docs/nuvem/supabase.sql` do projeto, cole e clique em **Run**. Deve aparecer "Success".

## 3. Login com código por e-mail
1. **Authentication → Sign In / Providers → Email**: deixe **Enable Email provider** ligado e
   **Confirm email** ligado. Em **Email OTP Length** deixe **6**. **Email OTP Expiration**: 600 segundos (10 min).
2. **Authentication → URL Configuration → Site URL**: coloque o endereço do jogo (o mesmo que vocês abrem no celular).
3. **Authentication → Emails → Templates**: em **Magic Link** e em **Confirm signup**, troque o texto por:

   Assunto: `Seu código do Portas Abertas: {{ .Token }}`

   Mensagem:
   ```html
   <h2>Portas Abertas</h2>
   <p>Seu código para salvar o jogo na nuvem é:</p>
   <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>Digite esse código no jogo. Ele vale por 10 minutos.</p>
   <p>Se não foi você, é só ignorar este e-mail.</p>
   ```
   (O importante é ter `{{ .Token }}` e **não** ter `{{ .ConfirmationURL }}`: assim chega um código, não um link.)

## 4. Envio dos e-mails pelo Brevo (para valer com o grupo)
O envio padrão do Supabase manda só alguns e-mails por hora: serve para o primeiro teste, não para o grupo todo.
1. Crie a conta grátis em brevo.com com portasabertasidle@gmail.com (grátis até 300 e-mails por dia).
2. No Brevo: **Senders & IP → Senders → Add a sender** → portasabertasidle@gmail.com, nome "Portas Abertas"; confirme o e-mail que chega.
3. No Brevo: **SMTP & API → SMTP** → anote **SMTP server** (`smtp-relay.brevo.com`), **Port** (587), **Login** e gere uma **SMTP key**.
4. No Supabase: **Authentication → Emails → SMTP Settings → Enable Custom SMTP**:
   Sender email `portasabertasidle@gmail.com`, Sender name `Portas Abertas`, Host `smtp-relay.brevo.com`, Port `587`,
   Username = o Login do Brevo, Password = a SMTP key. Salve.
5. Em **Authentication → Rate Limits**, suba "emails sent per hour" para uns 100.

No começo os e-mails podem cair no spam (o jogo avisa para olhar lá). Um domínio próprio resolve isso depois.

## 5. Mandar para o Claude
**Project Settings → API** (ou **Data API**):
- **Project URL** (algo como `https://abcdefgh.supabase.co`)
- **anon public** key (um texto comprido que começa com `eyJ`)

Essas duas são públicas. **Nunca** mande a `service_role` nem a senha do banco.

Depois disso, libere o endereço do projeto (`abcdefgh.supabase.co`) na rede da sessão do Claude, para ele testar de verdade.

## 6. Quando o Claude pedir os saves para equilibrar o jogo
1. **SQL Editor** → rode: `select save, ramo, loja, versao_jogo, atualizado_em from public.saves order by atualizado_em desc;`
2. Clique em **Export → CSV** e mande o arquivo. Ele não tem e-mail nem identificação da conta.
