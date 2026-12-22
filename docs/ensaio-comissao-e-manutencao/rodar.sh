#!/usr/bin/env bash
# Ensaio LOCAL das migrações 20261222170000 (comissão), 20261222171000 (manutenção) e 20261222172000 (extrato). Sobe um
# Postgres 16 descartável e para no primeiro cenário que não bater. Nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-comissao-e-manutencao/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
DIR=$(mktemp -d /tmp/ensaio-comissao-XXXXXX)
PORTA=${PORTA:-54337}
AQUI=docs/ensaio-comissao-e-manutencao
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; fi
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log -w start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT
P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q -t"

$P -f $AQUI/base.sql
ANTES=$($P -A -c "SELECT string_agg(proname || md5(prosrc), ',' ORDER BY proname) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND prolang <> 13")
for m in 20261222170000_comissao_vira_conta_a_pagar 20261222171000_manutencao_bloqueia_agenda_e_gera_conta 20261222172000_extrato_nao_repete_conta_paga; do
  $P -f supabase/migrations/$m.sql
done
$P -f $AQUI/ensaio.sql

echo "== dois cliques ao mesmo tempo: uma conta só"
SOU="SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false)"
$P -c "$SOU" -c "BEGIN; SELECT comissoes_gerar_contas(t_com(4), hoje_br()); SELECT pg_sleep(1); COMMIT;" >/dev/null & A=$!
sleep 0.3
if $P -c "$SOU" -c "SELECT comissoes_gerar_contas(t_com(4), hoje_br())" >/dev/null 2>"$DIR/corrida"; then echo "FALHOU: gerou duas"; exit 1; fi
wait $A
grep -q "já tem conta a pagar" "$DIR/corrida" && echo "OK uma conta"

echo "== desfazer devolve as funções de hoje"
$P -c "DO \$\$ DECLARE f text; BEGIN FOR f IN SELECT oid::regprocedure FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname LIKE 't\_%' LOOP EXECUTE 'DROP FUNCTION ' || f; END LOOP; END \$\$"
$P -f $AQUI/desfazer.sql
DEPOIS=$($P -A -c "SELECT string_agg(proname || md5(prosrc), ',' ORDER BY proname) FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND prolang <> 13")
[ "$ANTES" = "$DEPOIS" ] && echo "OK md5 de antes"
echo "== ENSAIO COMPLETO"
