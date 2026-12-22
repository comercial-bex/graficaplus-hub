#!/usr/bin/env bash
# Ensaio LOCAL de 20261222190000, 191000 e 192000 num Postgres descartável. Nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-ligacoes-da-os-e-do-flexi/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
# Pasta nova a cada vez, em /tmp; o script não apaga nada.
DIR=$(mktemp -d /tmp/ensaio-ligacoes-XXXXXX)
PORTA=${PORTA:-54333}
AQUI=docs/ensaio-ligacoes-da-os-e-do-flexi
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; fi
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log -w start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT
P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "CREATE DATABASE ensaio"
P="$P -d ensaio"
$P -f $AQUI/base.sql
$P -f supabase/migrations/20261024230000_flexi_jobs_importados.sql
$P -f supabase/migrations/20261024233000_flexi_vinculos.sql
$P -f $AQUI/antes.sql
for vez in 1 2; do   # duas vezes: tem de ser idempotente
  for m in 20261222190000_correcoes_com_botao 20261222191000_material_obrigatorio_da_os 20261222192000_flexi_material_e_tempo; do
    $P -f supabase/migrations/$m.sql 2> >(grep -v NOTICE >&2)
  done
done
$P -f $AQUI/ensaio.sql
echo "== ENSAIO COMPLETO"
