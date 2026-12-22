import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Carregando } from "@/components/bex/Carregando";
import { mensagemErro } from "@/lib/erros";
import { useAuth } from "@/lib/auth-context";
import { invalidarPainelDoCaixa } from "@/lib/invalidar-caixa";
import { candidatosParaLigar } from "@/domain/financeiro/conciliar-a-mao";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR");

export type LinhaDoExtrato = {
  id: string;
  data: string;
  descricao: string;
  valor: number;
  tipo: string;
};

/** Ligar uma linha do extrato ao lançamento do caixa que é o mesmo dinheiro. As regras são de `conciliar_transacao`. */
export function ConciliarAMaoDialog({
  linha,
  contaId,
  onFechar,
}: {
  linha: LinhaDoExtrato;
  contaId: string;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const podeLigar = hasPermission("pagamentos.confirm") && hasPermission("financeiro.read");
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const valor = Math.abs(Number(linha.valor));

  const {
    data: candidatos = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["conciliar-candidatos", linha.id],
    queryFn: async () => {
      const { data: movimentos, error: erroMov } = await supabase
        .from("caixa_movimentos")
        .select("id, data, descricao, valor, conta_id, conta_pagar_id, pagamento_id")
        .eq("tipo", linha.tipo === "credito" ? "entrada" : "saida")
        .eq("valor", valor)
        .eq("realizado", true)
        .order("data", { ascending: false })
        .limit(200);
      if (erroMov) throw erroMov;
      const ids = (movimentos ?? []).map((m) => m.id);
      if (ids.length === 0) return [];
      const [ligados, doExtrato] = await Promise.all([
        supabase
          .from("banco_transacoes")
          .select("caixa_movimento_id")
          .in("caixa_movimento_id", ids),
        // A conciliação automática marca a conta ou o pagamento na própria linha do extrato.
        supabase
          .from("caixa_movimentos")
          .select("conta_pagar_id, pagamento_id")
          .eq("origem", "extrato")
          .eq("valor", valor)
          .or("conta_pagar_id.not.is.null,pagamento_id.not.is.null"),
      ]);
      if (ligados.error) throw ligados.error;
      if (doExtrato.error) throw doExtrato.error;
      const comDono = new Set(
        [
          ...(ligados.data ?? []).map((l) => l.caixa_movimento_id),
          ...(doExtrato.data ?? []).flatMap((e) => [e.conta_pagar_id, e.pagamento_id]),
        ].filter((i): i is string => !!i),
      );
      return candidatosParaLigar(movimentos ?? [], comDono, {
        data: linha.data,
        conta_id: contaId,
      });
    },
  });

  const conciliar = useMutation({
    mutationFn: async () => {
      const { data, error: erro } = await supabase.rpc("conciliar_transacao", {
        p_transacao_id: linha.id,
        p_caixa_movimento_id: escolhido ?? "",
      });
      if (erro) throw erro;
      return data as { removeu_repetido?: boolean };
    },
    onSuccess: (r) => {
      toast.success(
        r?.removeu_repetido
          ? "Ligado. A linha repetida saiu do caixa e este dinheiro conta uma vez só."
          : "Ligado ao lançamento do caixa.",
      );
      for (const chave of [
        "saldo-contas",
        "banco-transacoes",
        "vw-fluxo-caixa",
        "caixa-movimentos",
        "conciliar-candidatos",
      ]) {
        void qc.invalidateQueries({ queryKey: [chave] });
      }
      invalidarPainelDoCaixa(qc);
      onFechar();
    },
    onError: (e) => toast.error(mensagemErro(e, "Não foi possível ligar o lançamento.")),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ligar ao lançamento do caixa</DialogTitle>
          <DialogDescription>
            {dataBR(linha.data)} · {linha.descricao} · {linha.tipo === "credito" ? "+" : "−"}{" "}
            {brl(valor)}. Escolha o lançamento que já estava no sistema e é este mesmo dinheiro. A
            cópia criada pela importação sai do caixa.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Carregando />
        ) : error ? (
          <p role="alert" className="text-sm">
            {mensagemErro(error, "Não foi possível ler o caixa.")}
          </p>
        ) : candidatos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum lançamento solto no caixa com este valor. Se não há outro registro deste
            dinheiro, não há nada a ligar.
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-label="Lançamentos do caixa com o mesmo valor"
            className="space-y-2"
          >
            {candidatos.map((m) => (
              <label
                key={m.id}
                className="flex cursor-pointer items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
              >
                <input
                  type="radio"
                  name="movimento-do-caixa"
                  checked={escolhido === m.id}
                  onChange={() => setEscolhido(m.id)}
                />
                <span className="min-w-0 flex-1">{m.descricao}</span>
                <span className="whitespace-nowrap tabular-nums text-muted-foreground">
                  {dataBR(m.data)}
                </span>
              </label>
            ))}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onFechar}>
            Cancelar
          </Button>
          <Button
            disabled={!podeLigar || !escolhido || conciliar.isPending}
            onClick={() => conciliar.mutate()}
          >
            {conciliar.isPending ? "Ligando…" : "Ligar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
