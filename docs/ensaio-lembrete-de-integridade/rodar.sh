#!/usr/bin/env bash
# Ensaio LOCAL da migração 20261223020000. Sobe um Postgres 16 descartável; nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-lembrete-de-integridade/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
DIR=${DIR:-/var/tmp/ensaio-integridade-pg}
PORTA=${PORTA:-54331}
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

rm -rf "$DIR"; mkdir -p "$DIR"; [ "$(id -u)" = 0 ] && chown postgres "$DIR"
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust -E UTF8 >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT

P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q -t"
$P -f docs/ensaio-lembrete-de-integridade/base.sql
$P -f "${MIGRACAO:-supabase/migrations/20261223020000_lembrete_de_integridade_num_aviso_so.sql}"
$P -f docs/ensaio-lembrete-de-integridade/ensaio.sql
$P -c "select 'hash ' || md5(regexp_replace(pg_get_functiondef('public.alerta_integridade_orcamentos(boolean)'::regprocedure),'\s+',' ','g'))"
