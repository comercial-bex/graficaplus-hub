-- Falta de material: o que está reservado para a própria OS, ou já saiu para ela, não falta.
--
-- APLICADA no banco vivo em 23/12/2026, com o sim do dono, direto pela consulta da Lovable (não está em drizzle/migrations).
--
-- Antes, `faltante` = previsto - saldo LIVRE. O saldo livre não conta o que está reservado, nem para a própria OS, então a
-- OS com tudo separado (ou já baixado) aparecia como "falta comprar", e "Comprar o que falta" abria rascunho de compra de
-- material que já estava na prateleira. `disponivel` continua sendo o saldo livre: a tela (`faltaDeVerdade`) faz a mesma
-- conta e dá o mesmo resultado antes e depois desta migração.
--
-- Só leitura: não muda reserva, estoque, OS nem pedido. Quem chama: `comprar_falta_da_os`, `sugerir_compra_da_os`,
-- `pendencias_do_sistema` e `baixar_estoque_os` (só no texto da recusa).
--
-- Desfazer: recriar a função sem os dois termos `reservado` e `saiu`.
CREATE OR REPLACE FUNCTION public.materiais_faltantes_os(p_os_id uuid)
 RETURNS TABLE(material_id uuid, material text, unidade text, necessario numeric, disponivel numeric, faltante numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with previsto as (
    select p.material_id, m.nome, coalesce(p.unidade, m.unidade) as unidade, sum(p.quantidade) as necessario,
           coalesce((select sum(l.quantidade - l.quantidade_reservada) from public.material_lotes l
                      where l.material_id = p.material_id and l.quantidade - l.quantidade_reservada > 0), 0) as livre,
           coalesce((select sum(r.quantidade - r.quantidade_baixada) from public.estoque_reservas r
                      where r.os_id = p_os_id and r.material_id = p.material_id
                        and r.status in ('reservada', 'parcial')), 0) as reservado,
           coalesce((select sum(case when e.tipo = 'saida' then e.quantidade
                                     when e.origem = 'estorno_os' then -e.quantidade else 0 end)
                       from public.movimentacoes_estoque e
                      where e.os_id = p_os_id and e.material_id = p.material_id), 0) as saiu
      from public.os_materiais_previstos p
      join public.materiais m on m.id = p.material_id
     where p.os_id = p_os_id
     group by p.material_id, m.nome, p.unidade, m.unidade
  )
  select v.material_id, v.nome, v.unidade, v.necessario, v.livre,
         -- A baixa arredonda em duas casas: resto menor que um centésimo não é falta.
         case when v.necessario - v.livre - v.reservado - v.saiu < 0.01 then 0
              else least(v.necessario, v.necessario - v.livre - v.reservado - v.saiu) end
    from previsto v
$function$;
