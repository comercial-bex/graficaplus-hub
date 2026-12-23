import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { db } from "@/lib/module-data";
import { mensagemErro } from "@/lib/erros";
import { hojeBr } from "@/lib/hoje-br";
import { acaoEm, diaDaAcao } from "@/domain/crm/proxima-acao";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Lead = { id: string; nome: string; proxima_acao?: string | null; proxima_acao_em?: string | null };

/** O que fazer com este contato e em que dia. Só grava: nenhuma mensagem sai daqui. */
export function ProximaAcaoDialog({ lead, onFechar }: { lead: Lead; onFechar: () => void }) {
  const qc = useQueryClient();
  const [acao, setAcao] = useState(lead.proxima_acao ?? "");
  const [dia, setDia] = useState(diaDaAcao(lead.proxima_acao_em) ?? hojeBr());
  const salvar = useMutation({
    mutationFn: async (limpar: boolean) => {
      const { data, error } = await db
        .from("leads")
        .update(
          limpar
            ? { proxima_acao: null, proxima_acao_em: null }
            : { proxima_acao: acao.trim(), proxima_acao_em: acaoEm(dia) },
        )
        .eq("id", lead.id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Seu perfil não pode alterar este contato.");
    },
    onSuccess: (_, limpar) => {
      toast.success(limpar ? "Ação concluída." : "Próxima ação marcada.");
      void qc.invalidateQueries({ queryKey: ["leads"] });
      onFechar();
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && !salvar.isPending && onFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Próxima ação</DialogTitle>
          <DialogDescription>O que fazer com {lead.nome} e em que dia. O cliente não recebe nada.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="acao-do-lead">O que fazer *</Label>
            <Input
              id="acao-do-lead"
              value={acao}
              onChange={(e) => setAcao(e.target.value)}
              placeholder="Ligar para fechar o banner"
              maxLength={200}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dia-do-lead">Dia *</Label>
            <Input id="dia-do-lead" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </div>
        </div>
        <DialogFooter className="gap-2">
          {lead.proxima_acao && (
            <Button variant="outline" disabled={salvar.isPending} onClick={() => salvar.mutate(true)}>
              Já fiz
            </Button>
          )}
          <Button disabled={!acao.trim() || !dia || salvar.isPending} onClick={() => salvar.mutate(false)}>
            {salvar.isPending ? "Salvando…" : "Marcar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
