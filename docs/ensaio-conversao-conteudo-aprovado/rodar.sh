#!/usr/bin/env bash
# Ensaio LOCAL da migração 20261222150000 (a OS só nasce do conteúdo aprovado). Sobe um Postgres 16 descartável, carrega
# o texto vivo das funções e para no primeiro cenário que não bater. Nada vai para produção.
# Uso, da raiz do repositório:  bash docs/ensaio-conversao-conteudo-aprovado/rodar.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
PG=${PG:-/usr/lib/postgresql/16/bin}
# Pasta nova a cada vez, em /tmp; o script não apaga nada.
DIR=$(mktemp -d /tmp/ensaio-conversao-XXXXXX)
PORTA=${PORTA:-54331}
AQUI=docs/ensaio-conversao-conteudo-aprovado
como_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }

if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; fi
como_pg "$PG/initdb -D $DIR/data -U postgres -A trust >/dev/null"
como_pg "$PG/pg_ctl -D $DIR/data -o '-p $PORTA -k $DIR' -l $DIR/pg.log start >/dev/null"
trap 'como_pg "$PG/pg_ctl -D $DIR/data stop -m fast >/dev/null" || true' EXIT

P="psql -h $DIR -p $PORTA -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "CREATE DATABASE ensaio"
P="$P -d ensaio"
$P -f docs/ensaio-aprovacoes-por-versao/base.sql >/dev/null 2>&1
$P -f supabase/migrations/20261216100000_aprovacoes_por_versao.sql >/dev/null 2>&1
$P -f supabase/migrations/20261216110000_pedir_nova_aprovacao_do_orcamento.sql >/dev/null 2>&1
$P -f $AQUI/base-da-conversao.sql
$P -f $AQUI/ensaio.sql

echo "== duas conversões ao mesmo tempo: uma OS só"
SESSAO="SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false)"
$P -c "$SESSAO" -c "BEGIN; SELECT converter_orcamento_em_os(t_id(14)); SELECT pg_sleep(1); COMMIT;" >/dev/null & A=$!
sleep 0.3
$P -c "$SESSAO" -c "SELECT converter_orcamento_em_os(t_id(14))" >/dev/null
wait $A
[ "$($P -tAc "SELECT t_os(14)")" = 1 ] && echo "OK uma OS"

echo "== item editado por outra pessoa no meio da conversão: recusa"
$P -c "CREATE OR REPLACE FUNCTION desconto_situacao_interna(uuid) RETURNS jsonb LANGUAGE sql AS \$\$ SELECT pg_sleep(1); SELECT '{\"pendente\": false}'::jsonb \$\$"
($P -c "$SESSAO" -c "SELECT converter_orcamento_em_os(t_id(15))" >"$DIR/corrida" 2>&1 || true) & A=$!
sleep 0.4
$P -c "UPDATE orcamento_itens SET descricao = 'Trocado no meio' WHERE id = t_id(151)"
wait $A
grep -q "Os itens deste orçamento mudaram" "$DIR/corrida"
[ "$($P -tAc "SELECT t_os(15)")" = 0 ] && echo "OK nenhuma OS do item trocado no meio"

echo "== desfazer devolve o corpo de hoje"
$P -f $AQUI/desfazer.sql
[ "$($P -tAc "SELECT md5(prosrc) FROM pg_proc WHERE proname = 'converter_orcamento_em_os'")" = 8c20377f4b69424aa21e1d0251bec075 ] && echo "OK md5 de antes"
[ "$($P -tAc "SELECT count(*) FROM pg_proc WHERE proname IN ('_orcamento_exigir_conteudo_aprovado', 'tg_orcamento_os_so_do_conteudo_aprovado')")" = 0 ]
echo "== ENSAIO COMPLETO"
