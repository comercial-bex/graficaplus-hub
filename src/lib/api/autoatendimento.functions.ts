/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { CatalogoDoAutoatendimento } from "@/domain/autoatendimento/previa";
import { ACABAMENTOS_COBRAVEIS } from "@/domain/orcamentos/cobranca-do-acabamento";
import {
  exigeQuemOrca,
  precoDeVendaDaPessoa,
  produtosParaIa,
  type LerPrecoDeVenda,
} from "@/lib/api/orcamento-ia.functions";

/**
 * O catálogo do autoatendimento: os produtos liberados, com o preço de tabela e o que cobra os acabamentos e as respostas.
 *
 * É só leitura e só para quem cria orçamento. Nada
 * deste arquivo escreve em mensagem, fila de envio ou orçamento.
 */
export const catalogoDoAutoatendimento = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CatalogoDoAutoatendimento> => {
    await exigeQuemOrca(context as any);
    const db = context.supabase as any;
    return lerCatalogo(db, precoDeVendaDaPessoa(db));
  });

/** A mesma leitura serve à tela de ensaio e ao servidor do WhatsApp; muda só de onde vem o preço de venda. */
export async function lerCatalogo(
  db: any,
  lerPreco: LerPrecoDeVenda,
): Promise<CatalogoDoAutoatendimento> {
  const [roteiros, precos, faixas, acabamentos, processos, maquinas] = await Promise.all([
    produtosParaIa(db),
    lerPreco(),
    db
      .from("produto_faixas_preco")
      .select(
        "id, produto_id, quantidade_minima, preco_unitario, preco_m2_referencia, vigencia_inicio, vigencia_fim",
      ),
    db
      .from("acabamentos")
      .select("nome, produto_servico_id")
      .in(
        "nome",
        ACABAMENTOS_COBRAVEIS.map((a) => a.acabamento),
      ),
    db.from("processos").select("id, nome, medida_cobrada, produto_servico_id"),
    db.from("maquinas_operacional").select("id, tipo, largura_util_m, comprimento_util_m"),
  ]);
  // Maquina ilegível conta como falha: sem o limite, o roteiro aceitaria peça que não cabe.
  for (const r of [precos, faixas, acabamentos, processos, maquinas]) {
    if (r.error) throw new Error("Não foi possível ler o catálogo do autoatendimento.");
  }
  const produtos = (precos.data ?? []) as any[];
  const num = (v: unknown) => (v == null || v === "" ? null : Number(v));
  const servico = (id: string | null) => produtos.find((p) => p.id === id);
  return {
    produtos: roteiros.map((r) => {
      const p = servico(r.id);
      const m = ((maquinas.data ?? []) as any[]).find((x) => x.id === p?.maquina_padrao_id);
      // Só o laser corta numa mesa fechada: a plotter puxa o rolo e o comprimento não limita.
      const mesa = m?.tipo === "laser_co2" && num(m.largura_util_m) && num(m.comprimento_util_m);
      return {
        ...r,
        preco: num(p?.preco_base),
        area_minima: num(p?.area_minima_cobrada),
        faixas: ((faixas.data ?? []) as any[])
          .filter((f) => f.produto_id === r.id)
          .map((f) => ({
            ...f,
            preco_unitario: Number(f.preco_unitario),
            preco_m2_referencia: num(f.preco_m2_referencia),
          })),
        maior_peca: mesa
          ? { largura: Number(m.largura_util_m), altura: Number(m.comprimento_util_m) }
          : null,
      };
    }),
    servicos_do_acabamento: ((acabamentos.data ?? []) as any[]).flatMap((a) => {
      const s = servico(a.produto_servico_id);
      return s
        ? [
            {
              acabamento: a.nome,
              id: s.id,
              nome: s.nome,
              unidade: s.unidade,
              preco: num(s.preco_base),
            },
          ]
        : [];
    }),
    processos: (processos.data ?? []) as any[],
    servicos: ((processos.data ?? []) as any[]).flatMap((x) => {
      const s = servico(x.produto_servico_id);
      return s
        ? [{ id: s.id, nome: s.nome, unidade: s.unidade, preco_base: num(s.preco_base) }]
        : [];
    }),
  };
}
