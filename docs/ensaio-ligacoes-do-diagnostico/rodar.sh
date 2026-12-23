#!/usr/bin/env bash
# Ensaio LOCAL das migrações 20261223100000 e 20261223110000 num Postgres 16 descartável. Nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-ligacoes-do-diagnostico/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
DIR=$(mktemp -d /tmp/ensaio-ligacoes-XXXXXX)
PORTA=${PORTA:-54341}
AQUI=docs/ensaio-ligacoes-do-diagnostico
M=supabase/migrations/20261223100000_ligacoes_do_diagnostico.sql
M2=supabase/migrations/20261223110000_converter_contato_ja_ligado.sql
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; fi
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log -w start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT
P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q -t -A"
RETRATO="SELECT md5(string_agg(x, ',' ORDER BY x)) FROM (SELECT proname || md5(prosrc) x FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname NOT LIKE 't\\_%'
  UNION ALL SELECT table_name || column_name FROM information_schema.columns WHERE table_schema = 'public' UNION ALL SELECT pg_get_viewdef('vw_fluxo_caixa'::regclass)) s"
$P -f $AQUI/base.sql
ANTES=$($P -c "$RETRATO")
$P -f $M -f $M2
$P -f $AQUI/ensaio.sql | grep -E '^(OK|FALHOU)'
echo "== rodar de novo não quebra"; $P -f $M -f $M2 2>/dev/null; echo OK
echo "== desfazer"; $P -f $AQUI/desfazer.sql
[ "$ANTES" = "$($P -c "$RETRATO")" ] && echo "OK igual a antes"
echo "== ENSAIO COMPLETO"
