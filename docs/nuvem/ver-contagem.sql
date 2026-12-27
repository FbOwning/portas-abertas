-- Para o dono: cole no SQL Editor do Supabase e salve. Vazio = o dia ainda não chegou. Menos de ~20 chegadas: a % engana.
-- origem: icone = abriu pelo ícone do iPhone (pode ser a mesma pessoa contada antes no Safari) · antigo = já jogava antes da contagem
select chegada, origem,
  sum(total) filter (where tipo = 'visita' and dia_n = 0) as chegaram,
  case when chegada + 1 <= h.hoje then coalesce(sum(total) filter (where tipo = 'visita' and dia_n = 1), 0) end as voltou_dia_1,
  case when chegada + 3 <= h.hoje then coalesce(sum(total) filter (where tipo = 'visita' and dia_n = 3), 0) end as voltou_dia_3,
  case when chegada + 7 <= h.hoje then coalesce(sum(total) filter (where tipo = 'visita' and dia_n = 7), 0) end as voltou_dia_7,
  coalesce(sum(total) filter (where tipo = 'tutorial'), 0) as fez_tutorial,
  coalesce(sum(total) filter (where tipo = 'venda1'), 0) as vendeu_1a_loja,
  coalesce(sum(total) filter (where tipo = 'venda3'), 0) as vendeu_3a_loja
from public.contagem, (select (now() at time zone 'America/Sao_Paulo')::date as hoje) h
group by chegada, origem, h.hoje order by chegada desc, chegaram desc nulls last;
