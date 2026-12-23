/* eslint-disable @typescript-eslint/no-explicit-any -- colunas e função fora dos tipos gerados */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";

/**
 * O orçamento que veio do autoatendimento espera o sim de quem aprova (permissão `desconto.approve`) antes de ir ao
 * cliente. Quem barra é o banco: sem aprovação não há link nem envio. Mudou o valor, a aprovação cai.
 */
export function AprovacaoInterna({ orcamentoId, status }: { orcamentoId: string; status: string }) {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const aprovacao = useQuery({
    queryKey: ["orcamento", orcamentoId, "aprovacao-interna"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("orcamentos")
        .select("exige_aprovacao_interna, aprovacao_interna_em")
        .eq("id", orcamentoId)
        .maybeSingle();
      if (error) throw error;
      return data as {
        exige_aprovacao_interna: boolean;
        aprovacao_interna_em: string | null;
      } | null;
    },
  });
  const aprovar = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase.rpc as any)("aprovar_orcamento_internamente", {
        p_orcamento_id: orcamentoId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Orçamento aprovado. Agora ele pode ser enviado ao cliente.");
      void qc.invalidateQueries({ queryKey: ["orcamento", orcamentoId] });
      void qc.invalidateQueries({ queryKey: ["autoatendimento", "esperando"] });
    },
    onError: (e) => toast.error(mensagemErro(e)),
  });
  if (
    !["rascunho", "enviado", "expirado"].includes(status) ||
    !aprovacao.data?.exige_aprovacao_interna
  )
    return null;
  const em = aprovacao.data.aprovacao_interna_em;
  if (em)
    return (
      <p className="md:pl-12 text-sm text-muted-foreground">
        Aprovado para envio em{" "}
        {new Date(em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}. Se o
        valor mudar, precisa aprovar de novo.
      </p>
    );
  return (
    <div
      className="md:ml-12 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted p-3 text-base"
      data-testid="aprovacao-interna"
    >
      <p className="min-w-0 flex-1 basis-60">
        Este orçamento veio do autoatendimento. Ele só vai ao cliente depois da aprovação do gestor
        ou do administrador.
      </p>
      {hasPermission("desconto.approve") && (
        <Button
          className="h-11 md:h-10"
          disabled={aprovar.isPending}
          onClick={() => aprovar.mutate()}
        >
          {aprovar.isPending ? "Aprovando..." : "Aprovar para envio"}
        </Button>
      )}
    </div>
  );
}
