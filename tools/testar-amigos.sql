-- Teste das regras de amigos (docs/nuvem/amigos.sql). Roda como superusuário pela API de gerenciamento:
-- cria 3 contas de teste, age como cada uma (role authenticated + jwt), confere e apaga tudo no fim.
-- Qualquer falha levanta 'FALHOU: ...'. Não toca em contas de verdade.
do $$
declare
  a uuid := '00000000-0000-4000-a000-00000000000a';
  b uuid := '00000000-0000-4000-a000-00000000000b';
  c uuid := '00000000-0000-4000-a000-00000000000c';
  r jsonb; t text; n int; ok boolean;
  procedure_as text;
begin
  delete from auth.users where id in (a, b, c);
  insert into auth.users (id, aud, role, email) values
    (a, 'authenticated', 'authenticated', 'teste-a@exemplo.invalid'),
    (b, 'authenticated', 'authenticated', 'teste-b@exemplo.invalid'),
    (c, 'authenticated', 'authenticated', 'teste-c@exemplo.invalid');

  -- como A
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  -- formato
  begin perform public.definir_nome('ab'); raise exception 'FALHOU: aceitou nome curto'; exception when others then
    if sqlerrm not like '%nome_formato%' then raise exception 'FALHOU: curto deu %', sqlerrm; end if; end;
  begin perform public.definir_nome('joão'); raise exception 'FALHOU: aceitou acento'; exception when others then
    if sqlerrm not like '%nome_formato%' then raise exception 'FALHOU: acento deu %', sqlerrm; end if; end;
  begin perform public.definir_nome('merdinha'); raise exception 'FALHOU: aceitou palavrão'; exception when others then
    if sqlerrm not like '%nome_feio%' then raise exception 'FALHOU: palavrão deu %', sqlerrm; end if; end;
  -- sem nome não pede amizade
  begin perform public.pedir_amizade('qualquer'); raise exception 'FALHOU: pediu sem nome'; exception when others then
    if sqlerrm not like '%sem_nome%' then raise exception 'FALHOU: sem nome deu %', sqlerrm; end if; end;
  -- 1ª escolha com erro de digitação: a 1ª troca é livre
  t := public.definir_nome('testw_a');
  if t <> 'testw_a' then raise exception 'FALHOU: 1º nome gravado %', t; end if;
  t := public.definir_nome('Teste_A');
  if t <> 'teste_a' then raise exception 'FALHOU: 1ª troca livre deu %', t; end if;
  -- a 2ª troca já espera 30 dias
  begin perform public.definir_nome('teste_a2'); raise exception 'FALHOU: trocou antes de 30 dias'; exception when others then
    if sqlerrm not like '%nome_cedo%' then raise exception 'FALHOU: cedo deu %', sqlerrm; end if; end;
  perform public.atualizar_vitrine('{"ramo":"padaria","wins":3}'::jsonb);
  begin perform public.atualizar_vitrine(jsonb_build_object('x', repeat('a', 9000))); raise exception 'FALHOU: vitrine grande'; exception when others then
    if sqlerrm not like '%vitrine_grande%' then raise exception 'FALHOU: vitrine grande deu %', sqlerrm; end if; end;

  -- como B
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.definir_nome('TESTE_A'); raise exception 'FALHOU: nome repetido'; exception when others then
    if sqlerrm not like '%nome_ocupado%' then raise exception 'FALHOU: ocupado deu %', sqlerrm; end if; end;
  perform public.definir_nome('teste_b');
  perform public.atualizar_vitrine('{"ramo":"loja","wins":1}'::jsonb);
  -- B não lê nada direto nas tabelas
  begin
    select count(*) into n from public.perfis;
    if n <> 0 then raise exception 'FALHOU: select direto em perfis viu % linhas', n; end if;
  exception when insufficient_privilege then null; -- melhor ainda: nem deixa ler
  end;
  -- não amigo: lista vazia
  r := public.meus_amigos();
  if jsonb_array_length(r->'amigos') <> 0 then raise exception 'FALHOU: viu amigo sem ser amigo'; end if;
  begin perform public.pedir_amizade('teste_b'); raise exception 'FALHOU: pediu a si mesmo'; exception when others then
    if sqlerrm not like '%voce_mesmo%' then raise exception 'FALHOU: si mesmo deu %', sqlerrm; end if; end;
  begin perform public.pedir_amizade('ninguem_aqui'); raise exception 'FALHOU: achou ninguém'; exception when others then
    if sqlerrm not like '%nao_achei%' then raise exception 'FALHOU: não achei deu %', sqlerrm; end if; end;
  t := public.pedir_amizade('@Teste_A');
  if t <> 'pedido' then raise exception 'FALHOU: pedido deu %', t; end if;
  r := public.meus_amigos();
  if r->'enviados' <> '["teste_a"]'::jsonb then raise exception 'FALHOU: enviados %', r->'enviados'; end if;
  begin perform public.enviar_presente('teste_a'); raise exception 'FALHOU: presente sem ser amigo'; exception when others then
    if sqlerrm not like '%nao_amigo%' then raise exception 'FALHOU: não amigo deu %', sqlerrm; end if; end;

  -- como A: vê o pedido e pede de volta → aceita (sem par duplicado)
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.meus_amigos();
  if r->'recebidos' <> '["teste_b"]'::jsonb then raise exception 'FALHOU: recebidos %', r->'recebidos'; end if;
  t := public.pedir_amizade('teste_b');
  if t <> 'aceita' then raise exception 'FALHOU: pedido mútuo deu %', t; end if;
  r := public.meus_amigos();
  if jsonb_array_length(r->'amigos') <> 1 or r->'amigos'->0->>'nome' <> 'teste_b' or (r->'amigos'->0->'vitrine'->>'wins')::int <> 1 then
    raise exception 'FALHOU: amigos %', r; end if;
  if (r->'amigos'->0->>'presente_hoje')::boolean then raise exception 'FALHOU: presente_hoje cedo'; end if;
  perform public.enviar_presente('teste_b');
  begin perform public.enviar_presente('teste_b'); raise exception 'FALHOU: 2 presentes no dia'; exception when others then
    if sqlerrm not like '%ja_mandou%' then raise exception 'FALHOU: já mandou deu %', sqlerrm; end if; end;
  r := public.meus_amigos();
  if not (r->'amigos'->0->>'presente_hoje')::boolean then raise exception 'FALHOU: presente_hoje não marcou'; end if;

  -- como B: resgata uma vez só
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  r := public.resgatar_presentes();
  if r <> '["teste_a"]'::jsonb then raise exception 'FALHOU: resgate %', r; end if;
  r := public.resgatar_presentes();
  if r <> '[]'::jsonb then raise exception 'FALHOU: resgatou 2 vezes %', r; end if;
  -- C (sem ser amigo) não vê a vitrine de ninguém
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', c, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.definir_nome('teste_c');
  r := public.meus_amigos();
  if jsonb_array_length(r->'amigos') <> 0 then raise exception 'FALHOU: C viu amigos'; end if;
  -- B desfaz a amizade com A
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  perform public.desfazer_amizade('teste_a');
  r := public.meus_amigos();
  if jsonb_array_length(r->'amigos') <> 0 then raise exception 'FALHOU: desfazer'; end if;
  -- sem login
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  execute 'set local role anon';
  begin perform public.meus_amigos(); raise exception 'FALHOU: anon chamou'; exception when others then
    if sqlerrm like 'FALHOU%' then raise; end if; end;
  execute 'reset role';
  -- conta apagada leva tudo junto
  delete from auth.users where id in (a, b, c);
  select count(*) into n from public.perfis where user_id in (a, b, c); if n <> 0 then raise exception 'FALHOU: cascata perfis'; end if;
  select count(*) into n from public.amizades where de in (a, b, c) or para in (a, b, c); if n <> 0 then raise exception 'FALHOU: cascata amizades'; end if;
  raise notice 'TUDO CERTO';
end $$;
