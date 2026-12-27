-- Portas Abertas — contagem anônima (7.7): só totais por grupo, nenhuma linha por pessoa.
-- Pode rodar de novo sem problema. Desenho: docs/superpowers/specs/2026-12-27-contagem-anonima-design.md
create table if not exists public.contagem (
  tipo text not null check (tipo in ('visita', 'tutorial', 'venda1', 'venda3')),
  chegada date not null,
  dia_n int not null check (dia_n between 0 and 60),
  origem text not null check (origem in ('direto', 'tiktok', 'instagram', 'grupo', 'amigo', 'icone', 'antigo')),
  total bigint not null default 0,
  primary key (tipo, chegada, dia_n, origem)
);
-- RLS ligada e sem políticas: ninguém lê nem escreve direto
alter table public.contagem enable row level security;
revoke all on public.contagem from anon, authenticated, public;

-- Soma 1 no grupo. Fora das listas ou de uma data que não seja hoje (±1 dia, por fuso): ignora sem erro.
create or replace function public.contar(p_tipo text, p_chegada date, p_dia int, p_origem text) returns void
  language plpgsql security definer set search_path = '' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_tipo is null or p_chegada is null or p_dia is null or p_origem is null
    or p_tipo not in ('visita', 'tutorial', 'venda1', 'venda3')
    or p_origem not in ('direto', 'tiktok', 'instagram', 'grupo', 'amigo', 'icone', 'antigo')
    or p_dia not between 0 and 60
    or p_chegada < date '2026-12-26' or p_chegada > hoje + 1
    or abs((p_chegada + p_dia) - hoje) > 1 then return; end if;
  insert into public.contagem as c (tipo, chegada, dia_n, origem, total) values (p_tipo, p_chegada, p_dia, p_origem, 1)
    on conflict (tipo, chegada, dia_n, origem) do update set total = c.total + 1;
end $$;
revoke all on function public.contar(text, date, int, text) from public;
grant execute on function public.contar(text, date, int, text) to anon, authenticated;
