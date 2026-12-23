import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { mensagemErro } from "@/lib/erros";
import { motivosDaLinha } from "@/domain/financeiro/origem-do-extrato";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const NENHUM = "sem-origem";

/** "De onde veio este dinheiro?", na linha do extrato que não tem pagamento nem conta ligada. */
export function OrigemDaLinha({
  id,
  tipo,
  descricao,
  motivo,
  podeEditar,
}: {
  id: string;
  tipo: string;
  descricao: string;
  motivo: string | null;
  podeEditar: boolean;
}) {
  const qc = useQueryClient();
  const opcoes = motivosDaLinha(tipo);
  const gravar = useMutation({
    mutationFn: async (valor: string) => {
      const { error } = await (supabase.rpc as any)("classificar_linha_do_extrato", {
        p_movimento_id: id,
        p_motivo: valor === NENHUM ? null : valor,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["caixa-movimentos"] });
      void qc.invalidateQueries({ queryKey: ["vw-fluxo-caixa"] });
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });
  if (!podeEditar) {
    return (
      <span className="text-xs text-muted-foreground">
        {opcoes.find((o) => o.valor === motivo)?.rotulo ?? "Origem não informada"}
      </span>
    );
  }
  return (
    <Select value={motivo ?? NENHUM} disabled={gravar.isPending} onValueChange={(v) => gravar.mutate(v)}>
      <SelectTrigger className="h-11 w-full sm:h-9 sm:w-72" aria-label={`Origem de ${descricao}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NENHUM}>Origem não informada</SelectItem>
        {opcoes.map((o) => (
          <SelectItem key={o.valor} value={o.valor}>
            {o.rotulo}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
