-- Portas Abertas — jogar com amigos (Atualização 7.0): @nome único, amizades, vitrine e presente por dia.
-- Pode rodar de novo sem problema (cria só o que falta e troca as funções).
-- Regras: o jogo nunca lê as tabelas direto; só chama as funções abaixo, que conferem quem está logado.
-- Só um amigo aceito vê a sua vitrine. Ninguém vê o e-mail de ninguém.

-- 1) Tabelas
create table if not exists public.perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null unique check (nome ~ '^[a-z0-9_]{3,15}$'),
  nome_mudado_em timestamptz not null default now(),
  vitrine jsonb check (vitrine is null or length(vitrine::text) <= 8192),
  vitrine_em timestamptz
);
create table if not exists public.amizades (
  de uuid not null references auth.users(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pendente' check (status in ('pendente', 'aceita')),
  criado_em timestamptz not null default now(),
  primary key (de, para),
  check (de <> para)
);
create index if not exists amizades_para on public.amizades (para);
create table if not exists public.presentes (
  de uuid not null references auth.users(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  resgatado_em timestamptz,
  criado_em timestamptz not null default now(),
  primary key (de, para, dia)
);
create index if not exists presentes_para on public.presentes (para) where resgatado_em is null;

-- RLS ligada e sem políticas: ninguém lê nem escreve direto (só as funções security definer)
alter table public.perfis enable row level security;
alter table public.amizades enable row level security;
alter table public.presentes enable row level security;
revoke all on public.perfis, public.amizades, public.presentes from anon, authenticated, public;

-- 2) Ajudantes (internos, não são chamados pelo jogo)
create or replace function public._eu() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem_login'; end if;
  return auth.uid();
end $$;

create or replace function public._hoje() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

-- '@Fulano ' → 'fulano'
create or replace function public._limpa_nome(p text) returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(coalesce(p, '')), '^@', ''))
$$;

create or replace function public._nome_feio(p text) returns boolean language plpgsql immutable set search_path = '' as $$
declare
  s text := translate(p, '013457@$', 'oieastas');
  junto text := replace(s, '_', '');
  -- palavras longas: basta conter
  longas text[] := array['merd','porra','caralh','bucet','xoxot','viado','arrombad','fodase','foder',
    'fodid','piroca','punheta','bosta','vagabund','desgraca','corno','cuzao','cuzinho','putaria','puteiro','filhodaputa',
    'babaca','otario','retardad','macaco','nazista','hitler','estupr','pedofil','siririca','boquete','safad','prostitut'];
  -- palavras curtas: só como palavra inteira (para não barrar "computador")
  curtas text[] := array['puta','puto','cu','pau','rola','pinto','pica','foda','fdp','vsf','pqp','tnc','krl','crl','gay'];
  w text;
begin
  foreach w in array longas loop
    if position(w in junto) > 0 then return true; end if;
  end loop;
  foreach w in array curtas loop
    if junto = w or w = any (string_to_array(s, '_')) then return true; end if;
  end loop;
  return false;
end $$;

create or replace function public._id_do_nome(p text) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare r uuid;
begin
  select user_id into r from public.perfis where nome = public._limpa_nome(p);
  if r is null then raise exception 'nao_achei'; end if;
  return r;
end $$;

create or replace function public._exige_nome(eu uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.perfis where user_id = eu) then raise exception 'sem_nome'; end if;
end $$;

create or replace function public._sao_amigos(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.amizades
    where status = 'aceita' and ((de = a and para = b) or (de = b and para = a)))
$$;

-- 3) Funções do jogo
create or replace function public.definir_nome(p_nome text) returns text
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu(); n text := public._limpa_nome(p_nome); atual record;
begin
  if n !~ '^[a-z0-9_]{3,15}$' then raise exception 'nome_formato'; end if;
  if public._nome_feio(n) then raise exception 'nome_feio'; end if;
  select nome, nome_mudado_em into atual from public.perfis where user_id = eu;
  if found then
    if atual.nome = n then return n; end if;
    if atual.nome_mudado_em > now() - interval '30 days' then raise exception 'nome_cedo'; end if;
  end if;
  if exists (select 1 from public.perfis where nome = n and user_id <> eu) then raise exception 'nome_ocupado'; end if;
  begin
    -- 1ª escolha: a data fica 30 dias para trás, assim a 1ª troca é livre (para corrigir erro de digitação)
    insert into public.perfis (user_id, nome, nome_mudado_em) values (eu, n, now() - interval '30 days')
      on conflict (user_id) do update set nome = excluded.nome, nome_mudado_em = now();
  exception when unique_violation then raise exception 'nome_ocupado';
  end;
  return n;
end $$;

create or replace function public.meu_perfil() returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := public._eu(); r jsonb;
begin
  select jsonb_build_object('nome', nome, 'nome_mudado_em', nome_mudado_em) into r from public.perfis where user_id = eu;
  return coalesce(r, jsonb_build_object('nome', null, 'nome_mudado_em', null));
end $$;

create or replace function public.atualizar_vitrine(p jsonb) returns void
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu();
begin
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'vitrine_formato'; end if;
  if length(p::text) > 8192 then raise exception 'vitrine_grande'; end if;
  update public.perfis set vitrine = p, vitrine_em = now() where user_id = eu;
  -- sem @nome ainda: a vitrine fica para depois (não é erro, o save sobe do mesmo jeito)
end $$;

create or replace function public.pedir_amizade(p_nome text) returns text
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu(); outro uuid;
begin
  perform public._exige_nome(eu);
  outro := public._id_do_nome(p_nome);
  if outro = eu then raise exception 'voce_mesmo'; end if;
  if public._sao_amigos(eu, outro) then raise exception 'ja_amigos'; end if;
  -- o outro já tinha me pedido: vira amizade
  if exists (select 1 from public.amizades where de = outro and para = eu and status = 'pendente') then
    if (select count(*) from public.amizades where status = 'aceita' and (de = eu or para = eu)) >= 50
      or (select count(*) from public.amizades where status = 'aceita' and (de = outro or para = outro)) >= 50 then
      raise exception 'limite_amigos';
    end if;
    update public.amizades set status = 'aceita' where de = outro and para = eu;
    delete from public.amizades where de = eu and para = outro;
    return 'aceita';
  end if;
  if exists (select 1 from public.amizades where de = eu and para = outro) then return 'pedido'; end if;
  if (select count(*) from public.amizades where status = 'aceita' and (de = eu or para = eu)) >= 50 then
    raise exception 'limite_amigos';
  end if;
  if (select count(*) from public.amizades where de = eu and status = 'pendente') >= 20 then
    raise exception 'limite_pedidos';
  end if;
  insert into public.amizades (de, para) values (eu, outro) on conflict do nothing;
  return 'pedido';
end $$;

create or replace function public.responder_pedido(p_nome text, p_aceitar boolean) returns void
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu(); outro uuid;
begin
  outro := public._id_do_nome(p_nome);
  if not exists (select 1 from public.amizades where de = outro and para = eu and status = 'pendente') then
    raise exception 'nao_achei';
  end if;
  if p_aceitar then
    perform public._exige_nome(eu);
    if (select count(*) from public.amizades where status = 'aceita' and (de = eu or para = eu)) >= 50
      or (select count(*) from public.amizades where status = 'aceita' and (de = outro or para = outro)) >= 50 then
      raise exception 'limite_amigos';
    end if;
    update public.amizades set status = 'aceita' where de = outro and para = eu;
    delete from public.amizades where de = eu and para = outro;
  else
    delete from public.amizades where de = outro and para = eu;
  end if;
end $$;

create or replace function public.desfazer_amizade(p_nome text) returns void
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu(); outro uuid;
begin
  outro := public._id_do_nome(p_nome);
  -- também cancela um pedido que eu mandei e ainda não foi respondido
  delete from public.amizades where (de = eu and para = outro) or (de = outro and para = eu and status = 'aceita');
end $$;

create or replace function public.meus_amigos() returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare eu uuid := public._eu(); hoje date := public._hoje();
begin
  return jsonb_build_object(
    'amigos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nome', p.nome,
        'vitrine', p.vitrine,
        'presente_hoje', exists (select 1 from public.presentes g where g.de = eu and g.para = p.user_id and g.dia = hoje)
      ) order by p.nome)
      from public.amizades a
      join public.perfis p on p.user_id = case when a.de = eu then a.para else a.de end
      where a.status = 'aceita' and (a.de = eu or a.para = eu)), '[]'::jsonb),
    'recebidos', coalesce((
      select jsonb_agg(p.nome order by a.criado_em)
      from public.amizades a join public.perfis p on p.user_id = a.de
      where a.para = eu and a.status = 'pendente'), '[]'::jsonb),
    'enviados', coalesce((
      select jsonb_agg(p.nome order by a.criado_em)
      from public.amizades a join public.perfis p on p.user_id = a.para
      where a.de = eu and a.status = 'pendente'), '[]'::jsonb)
  );
end $$;

create or replace function public.enviar_presente(p_nome text) returns void
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu(); outro uuid;
begin
  outro := public._id_do_nome(p_nome);
  if not public._sao_amigos(eu, outro) then raise exception 'nao_amigo'; end if;
  insert into public.presentes (de, para, dia) values (eu, outro, public._hoje());
exception when unique_violation then raise exception 'ja_mandou';
end $$;

create or replace function public.resgatar_presentes() returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare eu uuid := public._eu(); r jsonb;
begin
  with marcados as (
    update public.presentes set resgatado_em = now()
    where para = eu and resgatado_em is null
    returning de, criado_em
  )
  select coalesce(jsonb_agg(p.nome order by m.criado_em), '[]'::jsonb) into r
  from marcados m join public.perfis p on p.user_id = m.de;
  return r;
end $$;

-- 4) Quem pode chamar o quê: o jogo (logado) só as funções do item 3; os ajudantes ninguém de fora
revoke all on function public._eu(), public._hoje(), public._limpa_nome(text), public._nome_feio(text),
  public._id_do_nome(text), public._exige_nome(uuid), public._sao_amigos(uuid, uuid) from public, anon, authenticated;
revoke all on function public.definir_nome(text), public.meu_perfil(), public.atualizar_vitrine(jsonb),
  public.pedir_amizade(text), public.responder_pedido(text, boolean), public.desfazer_amizade(text),
  public.meus_amigos(), public.enviar_presente(text), public.resgatar_presentes() from public, anon;
grant execute on function public.definir_nome(text), public.meu_perfil(), public.atualizar_vitrine(jsonb),
  public.pedir_amizade(text), public.responder_pedido(text, boolean), public.desfazer_amizade(text),
  public.meus_amigos(), public.enviar_presente(text), public.resgatar_presentes() to authenticated;

-- 5) Para o dono: renomear alguém (rode sozinho no SQL Editor)
-- update public.perfis set nome = 'novo_nome' where nome = 'nome_ruim';
