import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  oQueFaltaParaVirarOs,
  orcamentosDaBusca,
  type OrcamentoSemOs,
} from "@/domain/orcamentos/ainda-nao-virou-os";
import { useAuth } from "@/lib/auth-context";
import { fromFinancialView } from "@/lib/supabase-financial-views";

/**
 * Quem procura uma OS que ainda não existe (25/12/2026): o financeiro buscou a OS de um pedido pago e não achou,
 * porque o orçamento ainda era rascunho, e perguntou no grupo. A busca de OS passa a dizer isso.
 */
export function OrcamentosQueNaoViraramOs({ termo }: { termo: string }) {
  const { hasPermission, nivelDeVisao } = useAuth();
  const buscar = termo.trim().length >= 2 && hasPermission("orcamentos.read");
  const { data = [] } = useQuery({
    queryKey: ["orcamentos-sem-os", nivelDeVisao],
    enabled: buscar,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await fromFinancialView("orcamentos", nivelDeVisao)
        .select("id, numero, titulo, status, cliente_nome, contato_nome")
        .in("status", ["rascunho", "enviado", "aprovado"])
        .is("os_id", null)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as OrcamentoSemOs[];
    },
  });
  const achados = buscar ? orcamentosDaBusca(data, termo) : [];
  if (achados.length === 0) return null;
  return (
    <div className="space-y-2 border-t border-border p-3 text-sm md:p-4">
      <p className="font-medium">Ainda não viraram OS</p>
      <ul className="space-y-2">
        {achados.map((o) => (
          <li key={o.id}>
            <Link
              to="/orcamentos/$id"
              params={{ id: o.id }}
              className="underline underline-offset-2"
            >
              Orçamento #{o.numero} · {o.cliente_nome || o.contato_nome || o.titulo}
            </Link>
            <span className="text-muted-foreground"> {oQueFaltaParaVirarOs(o.status)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
