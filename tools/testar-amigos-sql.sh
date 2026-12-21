#!/bin/bash
# Roda tools/testar-amigos.sql no projeto Supabase pela API de gerenciamento (o token vem do ambiente do Claude).
# Uso: bash tools/testar-amigos-sql.sh [arquivo.sql]   (sem argumento: o teste; com docs/nuvem/amigos.sql: aplica o SQL)
set -e
ARQ=${1:-tools/testar-amigos.sql}
python3 -c "import json,sys; print(json.dumps({'query': open(sys.argv[1]).read()}))" "$ARQ" \
  | curl -s -m 60 -X POST https://api.supabase.com/v1/projects/vqsmyijixehufqkppohr/database/query \
      -H "Content-Type: application/json" --data-binary @- -w "\nHTTP %{http_code}\n"
