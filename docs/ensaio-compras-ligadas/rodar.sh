#!/usr/bin/env bash
# Ensaio LOCAL das migrações 20261222160000 (compras ligadas ao contas a pagar) e 20261222200000 (parcelas). Sobe um Postgres 16 descartável e para no
# primeiro cenário que não bater. Nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-compras-ligadas/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
# Pasta nova a cada vez, em /tmp; o script não apaga nada.
DIR=$(mktemp -d /tmp/ensaio-compras-XXXXXX)
PORTA=${PORTA:-54337}
AQUI=docs/ensaio-compras-ligadas
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; fi
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT
P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "CREATE DATABASE ensaio"
P="$P -d ensaio"
$P -f $AQUI/base.sql
$P -f $AQUI/antes.sql
$P -f supabase/migrations/20261222160000_compras_ligadas_ao_contas_a_pagar.sql
$P -f supabase/migrations/20261222200000_compra_parcelada_por_parcela.sql
$P -f $AQUI/ensaio.sql
$P -f $AQUI/parcelas.sql

echo "== dois cliques ao mesmo tempo em Comprar o que falta: um rascunho por fornecedor"
S="SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000e1', false)"
$P -c "$S" -c "BEGIN; SELECT comprar_falta_da_os('00000000-0000-0000-0000-000000000052'); SELECT pg_sleep(1); COMMIT" >/dev/null & A=$!
sleep 0.3
$P -c "$S" -c "SELECT comprar_falta_da_os('00000000-0000-0000-0000-000000000052')" >/dev/null 2>"$DIR/corrida" || true
wait $A
grep -q "já está em pedido de compra" "$DIR/corrida"
[ "$($P -tAc "SELECT count(*) FROM pedidos_compra WHERE os_id = '00000000-0000-0000-0000-000000000052'")" = 1 ] && echo "OK um só" || { echo "FALHOU"; exit 1; }

echo "== a mesma compra pelos dois lados ao mesmo tempo: a segunda é avisada"
PED=$($P -tAc "SELECT id FROM pedidos_compra WHERE observacoes = 'corrida'")
ITEM=$($P -tAc "SELECT id FROM pedido_compra_itens WHERE pedido_id = '$PED'")
$P -c "$S" -c "BEGIN; SELECT receber_pedido_compra('$PED', '[{\"item_id\":\"$ITEM\",\"quantidade\":1}]', NULL, '{\"acao\":\"lancar\",\"vencimento\":\"$(date +%F)\"}'); SELECT pg_sleep(1); COMMIT" >/dev/null & A=$!
sleep 0.3
$P -c "$S" -c "SELECT t_compra('VENDA 999', 777, '{\"acao\":\"lancar\",\"vencimento\":\"$(date +%F)\"}')" >/dev/null 2>"$DIR/corrida2" || true
wait $A
grep -q "Já existe uma conta de R\$ 777,00" "$DIR/corrida2"
[ "$($P -tAc "SELECT count(*) FROM contas_pagar WHERE valor = 777")" = 1 ] && echo "OK uma conta só" || { echo "FALHOU"; exit 1; }

echo "== as duas últimas parcelas pagas ao mesmo tempo: a compra fica paga"
ADM="SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false)"
$P -c "$ADM" -c "SELECT t_compra('VENDA 200', 201, t_parcelas(NULL, '{10,40}'))" >/dev/null
$P -c "$ADM" -c "BEGIN; SELECT t_status('VENDA 200', 1, 'paga'); SELECT pg_sleep(1); COMMIT" >/dev/null & A=$!
sleep 0.3
$P -c "$ADM" -c "SELECT t_status('VENDA 200', 2, 'paga')" >/dev/null
wait $A
[ "$($P -tAc "SELECT pago FROM compras_fornecedor WHERE documento = 'VENDA 200'")" = t ] && echo "OK paga" || { echo "FALHOU"; exit 1; }

echo "== rodar de novo é recusado, sem mexer em nada"
for M in 20261222160000_compras_ligadas_ao_contas_a_pagar 20261222200000_compra_parcelada_por_parcela; do
  $P -f "supabase/migrations/$M.sql" >/dev/null 2>"$DIR/denovo" && exit 1
  grep -q "já rodou" "$DIR/denovo" && echo "OK recusada"
done
echo "== ENSAIO COMPLETO"
