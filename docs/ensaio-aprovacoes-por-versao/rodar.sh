#!/usr/bin/env bash
# Ensaio LOCAL das migrações 20261216100000 e 20261216110000 (aprovações por versão e nova aprovação).
# Sobe um Postgres 16 descartável, carrega base.sql (o mínimo do banco vivo, com o texto vivo das funções,
# lido em 16/12/2026) e roda ensaio.sql, que para no primeiro cenário que não bater. Nada vai para produção.
#
# Uso, da raiz do repositório:  bash docs/ensaio-aprovacoes-por-versao/rodar.sh
# Precisa de: /usr/lib/postgresql/16/bin (initdb, pg_ctl) e psql. Como root, roda o servidor como o usuário postgres.
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
DIR=${DIR:-/var/tmp/ensaio-aprovacoes-pg}
PORTA=${PORTA:-54329}
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

rm -rf "$DIR"; mkdir -p "$DIR"; [ "$(id -u)" = 0 ] && chown postgres "$DIR"
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT

P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "CREATE DATABASE ensaio" >/dev/null
$P -d ensaio -f docs/ensaio-aprovacoes-por-versao/base.sql 2>&1 | grep -c "igual ao vivo: t" | xargs echo "funções iguais ao vivo:"
$P -d ensaio -f docs/ensaio-aprovacoes-por-versao/ensaio.sql
