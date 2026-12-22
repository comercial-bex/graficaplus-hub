#!/usr/bin/env bash
# Ensaio LOCAL de 20261222110000 num Postgres descartável. Nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-liberacao-de-saldo/rodar.sh
set -euo pipefail
export LC_ALL=${LC_ALL:-en_US.UTF-8}
cd "$(dirname "$0")/../.."
PG=${PG:-$(dirname "$(command -v initdb)")}
DIR=$(mktemp -d /tmp/ensaio-liberacao.XXXXXX)
"$PG/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
"$PG/pg_ctl" -D "$DIR/data" -o "-p 54331 -k $DIR -c listen_addresses=''" -l "$DIR/pg.log" -w start >/dev/null
trap '"$PG/pg_ctl" -D "$DIR/data" stop -m fast >/dev/null; rm -rf "$DIR"' EXIT
P="psql -h $DIR -p 54331 -U postgres -d postgres -v ON_ERROR_STOP=1 -q"
M=supabase/migrations/20261222110000_liberacao_de_entrega_com_saldo.sql
$P -f docs/ensaio-liberacao-de-saldo/base.sql
$P -f $M
$P -f $M   # duas vezes: tem de ser idempotente
$P -f docs/ensaio-liberacao-de-saldo/ensaio.sql
