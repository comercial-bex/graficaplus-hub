import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { mensagemErro } from "@/lib/erros";
import { motivoValido, resumoDoSaldo, type SituacaoDoSaldo } from "@/domain/os/saldo-em-aberto";

const brl = (n: number | null) =>
  n == null ? "—" : Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");
const quando = (d: string | null) => (d ? new Date(d).toLocaleString("pt-BR") : "—");

const SITUACAO: Record<string, string> = {
  solicitada: "Esperando o gestor",
  aprovada: "Aprovada",
  recusada: "Recusada",
};

/**
 * Entrega com saldo devedor (22/12/2026): pedir, aprovar ou recusar, com histórico. Não registra
 * pagamento nenhum: a dívida segue no "A receber". Quem decide e quem vê valores é o banco.
 */
export function SaldoEmAberto({ osId }: { osId: string }) {
  const qc = useQueryClient();
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);

  const situacao = useQuery({
    queryKey: ["saldo-da-os", osId],
    staleTime: 0,
    retry: false,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("situacao_do_saldo_da_os", {
        p_os_id: osId,
      });
      // A tela pode ser publicada antes de a função existir no banco: aí o painel não aparece.
      if (error?.code === "PGRST202") return null;
      if (error) throw error;
      return data as SituacaoDoSaldo | null;
    },
  });

  if (situacao.error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Não consegui ver o saldo desta OS: {mensagemErro(situacao.error)}
      </p>
    );
  }
  const s = situacao.data;
  if (!s) return null;
  const r = resumoDoSaldo(s);
  if (!r.mostrar) return null;

  async function chamar(funcao: string, args: Record<string, unknown>, feito: string) {
    setEnviando(true);
    try {
      const { error } = await (supabase.rpc as any)(funcao, args);
      if (error) throw error;
      toast.success(feito);
      setTexto("");
      for (const chave of [
        ["saldo-da-os", osId],
        ["finalizar-travas", osId],
        ["kanban-bloqueios"],
        ["liberacoes-pendentes"],
        ["os", osId],
      ]) {
        void qc.invalidateQueries({ queryKey: chave });
      }
    } catch (e) {
      toast.error(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  }

  const pendente = r.pendente;
  const campo = `saldo-texto-${osId}`;

  return (
    <section
      aria-label="Saldo em aberto"
      className="space-y-2 rounded-lg border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 p-3 text-sm"
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <Wallet className="h-4 w-4" aria-hidden /> {r.titulo}
      </h3>
      <p className="text-muted-foreground">
        {s.cliente ?? "Cliente não informado"} · pedido #{s.numero}
      </p>
      {s.ve_valores && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums sm:grid-cols-5">
          {[
            ["Total", brl(s.total)],
            ["Recebido", brl(s.recebido)],
            ["Saldo", brl(s.saldo)],
            ["Vencimento", dia(s.vencimento)],
            ["Vencido do cliente", brl(s.vencido_do_cliente)],
          ].map(([rotulo, valor]) => (
            <div key={rotulo}>
              <dt className="text-xs text-muted-foreground">{rotulo}</dt>
              <dd className="font-medium">{valor}</dd>
            </div>
          ))}
        </dl>
      )}
      {(s.pagamentos?.length ?? 0) > 0 && (
        <details>
          <summary className="cursor-pointer text-xs">Histórico financeiro</summary>
          <ul className="mt-1 text-xs text-muted-foreground">
            {s.pagamentos!.map((p, i) => (
              <li key={i}>
                {brl(p.valor)} · {p.estorno ? "estorno" : p.status} · {dia(p.data)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {s.pedidos.length > 0 && (
        <ul className="space-y-1">
          {s.pedidos.map((p) => (
            <li key={p.id} className="rounded border border-border bg-background/60 p-2 text-xs">
              <strong>{SITUACAO[p.status] ?? p.status}</strong>
              {p.saldo != null && <> · saldo {brl(p.saldo)}</>}
              <span className="block">
                Pedido por {p.solicitante ?? "—"} em {quando(p.solicitado_em)}: {p.motivo}
              </span>
              {p.decidido_em && (
                <span className="block">
                  Decidido por {p.autorizador ?? "—"} em {quando(p.decidido_em)}: {p.justificativa}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {(r.podePedir || (pendente && s.pode_decidir)) && (
        <div className="space-y-2">
          <Label htmlFor={campo}>
            {pendente ? "Justificativa da decisão" : "Motivo da liberação"} *
          </Label>
          <Textarea id={campo} rows={2} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <p className="text-xs text-muted-foreground">
            Pelo menos 10 letras. Liberar não dá baixa: o saldo continua sendo cobrado.
          </p>
          <div className="flex flex-wrap gap-2">
            {enviando && <Loader2 className="h-4 w-4 animate-spin" aria-label="Enviando" />}
            {pendente ? (
              <>
                <Button
                  size="sm"
                  disabled={enviando || !motivoValido(texto)}
                  onClick={() =>
                    chamar(
                      "decidir_liberacao_de_saldo",
                      { p_id: pendente.id, p_aprovar: true, p_justificativa: texto },
                      "Entrega liberada",
                    )
                  }
                >
                  Aprovar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={enviando || !motivoValido(texto)}
                  onClick={() =>
                    chamar(
                      "decidir_liberacao_de_saldo",
                      { p_id: pendente.id, p_aprovar: false, p_justificativa: texto },
                      "Pedido recusado",
                    )
                  }
                >
                  Recusar
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                disabled={enviando || !motivoValido(texto)}
                onClick={() =>
                  chamar(
                    "pedir_liberacao_de_saldo",
                    { p_os_id: osId, p_motivo: texto },
                    "Pedido enviado ao gestor",
                  )
                }
              >
                {s.pode_decidir ? "Registrar pedido" : "Pedir autorização ao gestor"}
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
