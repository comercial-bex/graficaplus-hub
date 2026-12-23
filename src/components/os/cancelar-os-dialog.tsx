import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

/** O motivo fica no rastro da OS (quem e quando já estão no histórico de status). */
export async function registrarMotivoDoCancelamento(osId: string, motivo: string) {
  const { error } = await supabase.from("logs_auditoria").insert({
    entidade: "ordens_servico",
    entidade_id: osId,
    acao: "cancelamento",
    detalhes: { motivo },
  });
  if (error) toast.warning("OS cancelada, mas o motivo não foi registrado.");
}

/**
 * Cancelar a OS, com motivo. Um só diálogo para o Quadro e para a tela da OS (23/12/2026): na tela da OS, escolher
 * "Cancelado" na lista de etapas cancelava na hora, sem perguntar.
 */
export function CancelarOsDialog({
  numero,
  aberto,
  onFechar,
  onConfirmar,
}: {
  numero: number | string | null;
  aberto: boolean;
  onFechar: () => void;
  onConfirmar: (motivo: string) => void | Promise<void>;
}) {
  const [motivo, setMotivo] = useState("");
  useEffect(() => {
    if (aberto) setMotivo("");
  }, [aberto]);

  return (
    <AlertDialog open={aberto} onOpenChange={(v) => !v && onFechar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancelar a OS #{numero ?? ""}?</AlertDialogTitle>
          <AlertDialogDescription>
            A OS sai do quadro e o cliente não recebe aviso. O que faltava pagar deixa de ser cobrado. Se o
            cliente já pagou alguma parte, devolva pelo estorno, no financeiro da OS.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Textarea
          aria-label="Motivo do cancelamento"
          placeholder="Motivo (ex.: cliente desistiu, pedido em duplicidade)"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction disabled={motivo.trim().length < 5} onClick={() => void onConfirmar(motivo.trim())}>
            Cancelar a OS
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
