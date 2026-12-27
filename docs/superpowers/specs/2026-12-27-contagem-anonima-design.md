# Contagem anônima: quantos chegam, quantos voltam e onde param

**Por quê:** o dono vai buscar jogadores desconhecidos e hoje só enxerga quem cria conta. Precisa saber se eles voltam no dia seguinte e em uma semana, de onde vieram e em que ponto param.
**Situação:** desenho para aprovação do dono (27/12). Nada construído.

## Caminhos considerados
- **A. O aparelho faz a conta, o servidor só soma (recomendado).** Sem identificador nenhum. Não dá para seguir uma pessoa, só grupos.
- B. Número aleatório por aparelho. Mais detalhe por pessoa, mas vira dado rastreável e pede consentimento.
- C. Serviço pronto de estatística. Mais um fornecedor, e poucos medem volta por grupo de chegada sem identificar ninguém.

## Como funciona (A)
- O aparelho guarda, só nele, o dia da primeira abertura e o último dia contado (chave própria do localStorage, fora do save).
- Na primeira abertura de cada dia manda: dia da chegada, há quantos dias chegou, origem. O servidor soma 1 na linha desse grupo.
- Marcos, uma vez cada: terminou o tutorial, vendeu a 1ª loja, vendeu a 3ª loja.
- Origem: o link com `?de=tiktok` (lista fechada: tiktok, instagram, grupo, amigo; o resto vira "direto").
- Quem já tinha save quando a contagem entrou é "antigo" e fica separado dos novos.
- Sem internet: não conta e não atrapalha. Nunca trava nem atrasa o jogo.

## Servidor
- Tabela `contagem (tipo, chegada, dia_n, origem, total)`; só totais, nenhuma linha por pessoa.
- Escrita só pela função `contar(...)`, que valida tudo (datas plausíveis, dia_n 0 a 60, listas fechadas) e soma 1. Ninguém lê pela chave pública.
- Leitura: o dono pela consulta salva no painel do Supabase, ou pedindo ao Claude.

## Privacidade
- Não vai: nome, @nome, e-mail, save, número do aparelho. A requisição usa a chave pública, nunca a sessão de quem tem conta.
- Como em qualquer site, o provedor recebe o endereço de internet (IP) na conexão; não gravamos nem usamos. A política diz isso.
- A política hoje promete "sem conta, nada sai do seu aparelho": muda ANTES da primeira contagem, com aviso na janela de novidades e nas notas.
- Ajustes → "📊 Ajudar com a contagem anônima", ligado de início; desligado, nada é enviado.
- Quem é novo vê uma linha com o link da política no começo do jogo.

## Limites (dizer ao dono)
- iPhone: Safari e ícone da tela inicial têm memórias separadas; quem instala pode contar como duas pessoas.
- Limpar os dados ou trocar de aparelho conta como pessoa nova. Alguém mal-intencionado pode inflar os números.
- Com menos de ~20 chegadas, a porcentagem engana.

## Referência para decidir
Chegadas por dia e origem; % que volta no dia 1, 3 e 7; % que termina o tutorial, vende a 1ª e a 3ª loja.
