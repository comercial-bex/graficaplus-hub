import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { mensagemErro } from "@/lib/erros";
import { etapasQueSeForcam, rotuloBloqueio, rotuloDe } from "@/domain/os/etapas";

const MINIMO_DO_MOTIVO = 10;

/**
 * Passar a OS por cima das travas da etapa, com motivo escrito. Só admin (`os.status.override`), e o banco confere de
 * novo. Concluir e cancelar ficam de fora: cada um tem o seu caminho.
 */
export function ForcarEtapaDialog({
  osId,
  numero,
  status,
  aberto,
  onFechar,
}: {
  osId: string;
  numero: number;
  status: string;
  aberto: boolean;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const [novo, setNovo] = useState("");
  const [motivo, setMotivo] = useState("");

  function fechar() {
    setNovo("");
    setMotivo("");
    onFechar();
  }

  const forcar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("forcar_transicao_os", {
        p_os_id: osId,
        p_novo_status: novo,
        p_motivo: motivo.trim(),
      });
      if (error) throw error;
      return data as { validacoes_ignoradas?: string[] };
    },
    onSuccess: (r) => {
      const ignoradas = r?.validacoes_ignoradas ?? [];
      toast.success(`OS nº ${numero} em ${rotuloDe(novo)}`, {
        description:
          ignoradas.length > 0
            ? `Passou sem: ${ignoradas.map(rotuloBloqueio).join(" · ")}. O motivo ficou no histórico.`
            : "O motivo ficou no histórico da OS.",
      });
      for (const chave of ["os", "historico-os", "os-materiais", "resultado-os"]) {
        void qc.invalidateQueries({ queryKey: [chave, osId] });
      }
      fechar();
    },
    onError: (e) => toast.error(mensagemErro(e, "Não foi possível forçar a etapa.")),
  });

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && fechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Forçar etapa da OS nº {numero}</DialogTitle>
          <DialogDescription>
            Use quando a OS precisa andar mesmo com uma trava. A etapa atual é {rotuloDe(status)}. O
            motivo e as travas ignoradas ficam no histórico.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="forcar-etapa-nova">Nova etapa</Label>
            <Select value={novo} onValueChange={setNovo}>
              <SelectTrigger id="forcar-etapa-nova">
                <SelectValue placeholder="Escolha a etapa" />
              </SelectTrigger>
              <SelectContent>
                {etapasQueSeForcam(status).map((s) => (
                  <SelectItem key={s.status} value={s.status}>
                    {s.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="forcar-etapa-motivo">Motivo</Label>
            <Textarea
              id="forcar-etapa-motivo"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex.: o cliente mandou o arquivo final direto para a máquina"
            />
            <p className="text-sm text-muted-foreground">
              Escreva pelo menos {MINIMO_DO_MOTIVO} letras.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={fechar}>
            Cancelar
          </Button>
          <Button
            disabled={!novo || motivo.trim().length < MINIMO_DO_MOTIVO || forcar.isPending}
            onClick={() => forcar.mutate()}
          >
            {forcar.isPending ? "Forçando…" : "Forçar etapa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
