-- Portas Abertas — save na nuvem (Fase 1). Cole tudo no SQL Editor do Supabase e clique em "Run".
-- Pode rodar de novo sem problema (cria só o que falta).

-- 1) Um save por jogador
create table if not exists public.saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save text not null check (length(save) <= 600000),   -- o mesmo código do backup ("EMPREENDEDOR1:...")
  reserva text check (reserva is null or length(reserva) <= 600000), -- o save que ficou de fora na última escolha
  ramo text check (length(ramo) <= 40),                -- resumo para a tela de escolha e para equilibrar o jogo
  loja int, dinheiro double precision,
  versao_jogo text check (length(versao_jogo) <= 20),
  aparelho text check (length(aparelho) <= 40),
  aceite_privacidade timestamptz,
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);

-- 2) As datas são sempre do servidor: o jogo não consegue inventar "atualizado_em" nem "criado_em",
--    e é por "atualizado_em" que um aparelho sabe se outro subiu um save no meio.
create or replace function public.saves_datas() returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := clock_timestamp();
  if tg_op = 'INSERT' then new.criado_em := clock_timestamp();
  else new.criado_em := old.criado_em; new.user_id := old.user_id;
  end if;
  return new;
end $$;
drop trigger if exists saves_datas on public.saves;
create trigger saves_datas before insert or update on public.saves for each row execute function public.saves_datas();

-- 3) Cada um só vê e mexe na própria linha (sem conta, nada)
alter table public.saves enable row level security;
drop policy if exists "ler o meu" on public.saves;
drop policy if exists "criar o meu" on public.saves;
drop policy if exists "mudar o meu" on public.saves;
create policy "ler o meu"   on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "criar o meu" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mudar o meu" on public.saves for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- (sem política de delete: apagar só pela função abaixo, que apaga a conta inteira)
revoke all on public.saves from anon;
revoke truncate, references, trigger on public.saves from authenticated; -- o jogo só lê, cria e muda
grant select, insert, update on public.saves to authenticated; -- explícito: vale mesmo com "Automatically expose new tables" desmarcado

-- 4) "Apagar minha conta": apaga o usuário e, em cascata, o save
create or replace function public.apagar_minha_conta() returns void
  language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem login'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

-- 5) Para equilibrar o jogo (rode sozinho quando o Claude pedir, e baixe o resultado em CSV).
--    Não traz e-mail nem identificador da conta.
-- select save, ramo, loja, versao_jogo, atualizado_em from public.saves order by atualizado_em desc;
