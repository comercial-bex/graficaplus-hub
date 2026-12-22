#!/usr/bin/env bash
# Ensaio LOCAL da migração 20261222183000 (pesquisa do pós-venda). Sobe um Postgres 16 descartável e para no primeiro
# cenário que não bater. Nada vai para produção e nenhuma mensagem sai.
# Uso, da raiz do repositório:  bash docs/ensaio-pesquisa-do-pos-venda/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
DIR=$(mktemp -d /tmp/ensaio-pesquisa-XXXXXX)
PORTA=${PORTA:-54337}
AQUI=docs/ensaio-pesquisa-do-pos-venda
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; fi
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT

P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "CREATE DATABASE ensaio"
P="$P -d ensaio"
$P -f $AQUI/base.sql
$P -f supabase/migrations/20261222183000_pesquisa_do_pos_venda_ao_cliente.sql
$P -tA -f $AQUI/ensaio.sql 2>&1 | grep -E "OK|FALHOU|ERROR"
[ "${PIPESTATUS[0]}" = 0 ]

echo "== dois cliques ao mesmo tempo: uma mensagem só"
$P -c "UPDATE clientes SET whatsapp_principal = '(96) 99111-0002' WHERE id = '00000000-0000-0000-0000-0000000000c2'"
$P -c "BEGIN; SELECT t_enviar('a1', 2); SELECT pg_sleep(1); COMMIT;" >/dev/null & A=$!
sleep 0.3
if $P -c "SELECT t_enviar('a1', 2)" >/dev/null 2>"$DIR/segundo"; then echo "FALHOU: o segundo clique passou"; exit 1; fi
wait $A
grep -q "já está na fila" "$DIR/segundo" && echo "OK o segundo clique foi recusado"

echo "== desfazer e aplicar de novo"
$P -f $AQUI/desfazer.sql
[ "$($P -tAc "SELECT count(*) FROM pos_venda_respostas")" = 2 ] && echo "OK as respostas ficaram"
$P -f supabase/migrations/20261222183000_pesquisa_do_pos_venda_ao_cliente.sql
echo "== ENSAIO COMPLETO"
