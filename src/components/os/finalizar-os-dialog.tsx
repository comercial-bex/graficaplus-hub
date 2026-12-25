import { totalRecebido } from "@/domain/financeiro/pagamentos-validos";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, PackageCheck, Store, Truck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { etapaDe, rotuloBloqueio } from "@/domain/os/etapas";
import { bloqueiosSemDinheiro } from "@/domain/os/bloqueio-sem-dinheiro";
import { TravaComAcao } from "@/components/os/trava-com-acao";
import { SaldoEmAberto } from "@/components/os/saldo-em-aberto";
import { avisoDoStatus, ROTULO_DO_AVISO } from "@/domain/os/movimentos";
import { quandoOAvisoSai } from "@/domain/whatsapp/horario-do-aviso";
import { AVISO_GRANDE, avisoDeMaterialSemBaixa } from "@/domain/os/materiais-da-os";
import type { BloqueioOs } from "@/components/kanban/cartao-os";
import { cn } from "@/lib/utils";

/**
 * Finalizar o pedido, guiado (24/10/2026).
 *
 * Antes: escolher "Concluído" numa lista de 26 status, sem confirmação; se algo
 * faltasse, um aviso que sumia em segundos; nada dizia se o dinheiro tinha
 * entrado nem se o cliente seria avisado. Aqui a pessoa vê, antes de decidir:
 *   1. o que o banco ainda exige (as mesmas travas do `fechar_os`);
 *   2. quanto já foi recebido e quanto falta (para quem vê dinheiro);
 *   3. o caminho — o cliente retira, nós entregamos, ou já foi entregue — e o
 *      aviso que o cliente recebe em cada um.
 * Retirada e entrega não concluem: deixam o pedido pronto e avisam o cliente.
 * Só "já foi entregue" fecha a OS.
 *
 * Correção de 10/12/2026 (OS 238): as travas são lidas PARA O CAMINHO ESCOLHIDO, não
 * sempre para "concluído". O texto antigo ("isso só impede concluir; retirada e entrega
 * seguem liberadas") era falso para "Atendimento não validado pelo gestor": o banco
 * recusa essa saída do Atendimento para qualquer etapa adiante (`os_bloqueios_para` e o
 * gatilho `tg_os_atendimento_sem_atalho`). E a trava agora traz a saída: o gestor valida
 * ali mesmo; quem não é gestor pede ao gestor.
 *
 * 23/12/2026: toda trava tem a sua saída (`TravaComAcao`), inclusive as que só o `fechar_os` conhece, que ficam na
 * tela em vez de sumir num aviso. OS que já está na saída abre em "Já foi entregue".
 */

type Caminho = "retirada" | "entrega" | "concluir";

const CAMINHOS: { chave: Caminho; titulo: string; texto: string; status: string; Icone: typeof Store }[] = [
  { chave: "retirada", titulo: "O cliente vai retirar", texto: "Fica pronto no balcão.", status: "aguardando_retirada", Icone: Store },
  { chave: "entrega", titulo: "Nós vamos entregar", texto: "Fica pronto para entrega.", status: "aguardando_entrega", Icone: Truck },
  { chave: "concluir", titulo: "Já foi entregue", texto: "Conclui e encerra a OS.", status: "concluido", Icone: PackageCheck },
];

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function FinalizarOsDialog({
  osId,
  numero,
  valorTotal,
  status,
  concluir = false,
  aberto,
  onFechar,
}: {
  osId: string;
  numero: number | string;
  valorTotal: number | null;
  /** A etapa atual: a OS que já está na saída não é oferecida para a etapa em que está. */
  status: string;
  /** A pessoa escolheu "Concluído": abre direto nesse caminho. */
  concluir?: boolean;
  aberto: boolean;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const { canSeeFinancials, canSeePrices, hasPermission } = useAuth();
  const podeConcluir = hasPermission("os.close");
  const caminhos = CAMINHOS.filter((c) => c.status !== status && (c.chave !== "concluir" || podeConcluir));
  const inicial: Caminho =
    podeConcluir && (concluir || etapaDe(status) === "saida") ? "concluir" : (caminhos[0]?.chave ?? "retirada");
  const [caminho, setCaminho] = useState<Caminho>(inicial);
  const [recusas, setRecusas] = useState<string[]>([]);
  const [trabalhando, setTrabalhando] = useState(false);
  const statusDoCaminho = CAMINHOS.find((c) => c.chave === caminho)!.status;

  useEffect(() => {
    if (!aberto) return;
    setCaminho(inicial);
    setRecusas([]);
    // Só ao abrir: depois disso quem escolhe o caminho é a pessoa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  const travas = useQuery({
    // Começa por "kanban-bloqueios": todo botão que resolve uma trava já refaz as consultas com esse começo.
    queryKey: ["kanban-bloqueios", "finalizar", osId, statusDoCaminho],
    enabled: aberto,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("os_bloqueios_para", { os_id: osId, novo_status: statusDoCaminho });
      if (error) throw error;
      return bloqueiosSemDinheiro((data ?? []) as BloqueioOs[], canSeeFinancials, canSeePrices);
    },
  });

  const recebido = useQuery({
    queryKey: ["finalizar-recebido", osId],
    enabled: aberto && canSeePrices,
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("pagamentos").select("id, valor, status, pagamento_estornado_id").eq("os_id", osId);
      if (error) throw error;
      return totalRecebido(data ?? []);
    },
  });

  const escolhido = CAMINHOS.find((c) => c.chave === caminho)!;
  const aviso = avisoDoStatus(escolhido.status);
  const bloqueado = (travas.data?.length ?? 0) > 0;
  const falta = valorTotal != null && recebido.data != null ? Math.max(valorTotal - recebido.data, 0) : null;

  async function confirmar() {
    setTrabalhando(true);
    setRecusas([]);
    let estimativas: string[] = [];
    try {
      if (caminho === "concluir") {
        const { data, error } = await (supabase.rpc as any)("fechar_os", { os_id: osId });
        if (error) throw error;
        const res = data as { fechada?: boolean; bloqueios?: string[]; estimativas?: string[] } | null;
        if (res && res.fechada === false) {
          setRecusas(res.bloqueios ?? []);
          toast.error("A OS ainda não pode ser fechada", { description: "Veja no topo o que falta." });
          void travas.refetch();
          return;
        }
        estimativas = res?.estimativas ?? [];
      } else {
        const { error } = await (supabase.rpc as any)("avancar_os_status", { os_id: osId, novo_status: escolhido.status });
        if (error) throw error;
      }
      toast.success(`Pedido #${numero}: ${escolhido.titulo.toLowerCase()}`, {
        description:
          (estimativas.length > 0 ? "Fechada com estimativa. Veja o motivo no topo do pedido. " : "") +
          (aviso
            ? `O cliente recebe "${ROTULO_DO_AVISO[aviso] ?? "aviso"}" no WhatsApp ${quandoOAvisoSai(new Date())}.`
            : "Esta etapa não avisa o cliente."),
      });
      const semBaixa = avisoDeMaterialSemBaixa(estimativas);
      if (semBaixa) toast.warning("Material sem baixa", { description: semBaixa, ...AVISO_GRANDE });
      for (const chave of [["os", osId], ["kanban-os"], ["os-materiais", osId], ["historico-estoque", osId], ["resultado-os", osId], ["snapshot-os", osId], ["pag-os", osId], ["kanban-bloqueios"]]) {
        void qc.invalidateQueries({ queryKey: chave });
      }
      onFechar();
    } catch (e) {
      toast.error(mensagemErro(e));
    } finally {
      setTrabalhando(false);
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && !trabalhando && onFechar()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Finalizar o pedido #{numero}</DialogTitle>
          <DialogDescription>Confira o que falta, escolha como o cliente recebe e confirme. Ele é avisado pelo WhatsApp.</DialogDescription>
        </DialogHeader>

        <section aria-labelledby="fin-faltas" className="space-y-1.5">
          <h3 id="fin-faltas" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {caminho === "concluir" ? "O que o sistema exige para concluir" : "O que o sistema exige para deixar pronto"}
          </h3>
          {travas.isLoading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Conferindo…</p>
          ) : travas.error ? (
            <p className="text-sm text-destructive" role="alert">Não consegui conferir agora: {mensagemErro(travas.error)}</p>
          ) : (travas.data ?? []).length === 0 && recusas.length > 0 ? (
            <p className="text-sm text-muted-foreground">O sistema recusou. Resolva os itens abaixo e confirme de novo.</p>
          ) : (travas.data ?? []).length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-[color:var(--bex-lime)]"><CheckCircle2 className="h-4 w-4" /> Nada pendente: pode confirmar.</p>
          ) : (
            <ul className="space-y-1.5">
              {(travas.data ?? []).map((b) => (
                <TravaComAcao
                  key={b.codigo}
                  trava={b}
                  os={{ id: osId, numero: Number(numero) }}
                  aoResolver={() => void travas.refetch()}
                  aoSair={onFechar}
                />
              ))}
            </ul>
          )}
        </section>

        {recusas.length > 0 && (
          <section role="alert" aria-label="O que impediu de concluir" className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">O que impediu de concluir</h3>
            <ul className="space-y-1.5">
              {recusas.map((codigo) => (
                <TravaComAcao
                  key={codigo}
                  trava={{ codigo, titulo: rotuloBloqueio(codigo), resolver: "" }}
                  os={{ id: osId, numero: Number(numero) }}
                  aoSair={onFechar}
                />
              ))}
            </ul>
          </section>
        )}

        {canSeePrices && valorTotal != null && (
          <section aria-label="Dinheiro do pedido" className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span>Valor do pedido <strong className="tabular-nums">{brl(valorTotal)}</strong></span>
              <span>Recebido <strong className="tabular-nums">{recebido.data != null ? brl(recebido.data) : "…"}</strong></span>
              {falta != null && (
                <span className={cn(falta > 0 ? "text-[color:var(--bex-amber)]" : "text-[color:var(--bex-lime)]")}>
                  {falta > 0 ? `Falta receber ${brl(falta)}` : "Totalmente recebido"}
                </span>
              )}
            </div>
          </section>
        )}

        {aberto && <SaldoEmAberto osId={osId} />}

        <section aria-labelledby="fin-caminho" className="space-y-2">
          <h3 id="fin-caminho" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Como o cliente recebe?</h3>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-labelledby="fin-caminho">
            {caminhos.map(({ chave, titulo, texto, Icone }) => (
              <button
                key={chave}
                type="button"
                role="radio"
                aria-checked={caminho === chave}
                onClick={() => {
                  setCaminho(chave);
                  setRecusas([]);
                }}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-3 text-left text-sm transition-colors",
                  caminho === chave ? "border-[color:var(--bex-cyan)] bg-[color:var(--bex-cyan)]/10" : "border-border hover:bg-muted",
                )}
              >
                <Icone className="h-4 w-4" aria-hidden />
                <span className="font-medium">{titulo}</span>
                <span className="text-xs text-muted-foreground">{texto}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {aviso ? <>Aviso ao cliente: <strong>{ROTULO_DO_AVISO[aviso]}</strong>, pelo WhatsApp, {quandoOAvisoSai(new Date())}.</> : "Esta etapa não avisa o cliente."}
          </p>
        </section>

        <DialogFooter>
          <Button variant="outline" onClick={onFechar} disabled={trabalhando}>Cancelar</Button>
          <Button onClick={confirmar} disabled={trabalhando || bloqueado || travas.isLoading}>
            {trabalhando && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
            {bloqueado ? "Resolva o que falta para confirmar" :`Confirmar: ${escolhido.titulo.toLowerCase()}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
