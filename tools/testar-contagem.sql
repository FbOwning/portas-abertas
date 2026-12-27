-- Testa a contagem como visitante anônimo e desfaz tudo no fim (o erro "OK" é o resultado esperado: ele cancela a transação)
do $$
declare h date := (now() at time zone 'America/Sao_Paulo')::date; n int; antes bigint; r text := '';
begin
  delete from public.contagem;
  set local role anon;
  perform public.contar('visita', h, 0, 'tiktok'); perform public.contar('visita', h, 0, 'tiktok'); perform public.contar('venda1', h, 0, 'tiktok');
  perform public.contar('visita', h, 5, 'tiktok'); perform public.contar('visita', h - 400, 400, 'direto'); perform public.contar('hack', h, 0, 'direto');
  perform public.contar('visita', h, 0, 'fulano@x.com'); perform public.contar(null, h, 0, 'direto'); perform public.contar('visita', h + 9, 0, 'direto');
  begin perform 1 from public.contagem; r := r || 'LEU! '; exception when insufficient_privilege then null; end;
  begin insert into public.contagem values ('visita', h, 0, 'direto', 999); r := r || 'ESCREVEU! '; exception when insufficient_privilege then null; end;
  reset role;
  select count(*) into n from public.contagem; select total into antes from public.contagem where tipo = 'visita';
  if n <> 2 or antes <> 2 then r := r || format('linhas %s total %s', n, antes); end if;
  if r = '' then raise exception 'OK: contagem certa, anonimo nao le nem escreve direto'; else raise exception 'FALHOU: %', r; end if;
end $$;
