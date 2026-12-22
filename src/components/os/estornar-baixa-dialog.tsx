import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { mensagemErro } from "@/lib/erros";
import { depoisDoEstorno } from "@/domain/os/estorno-da-baixa";

export type SaidaParaEstornar = { id: string; material: string; quantidade: string };

/**
 * Devolver ao estoque o que a baixa da OS tirou. O banco estorna uma saída por vez (`estornar_baixa_estoque_os`,
 * chave `estoque.reverse`); se uma falhar, as anteriores já voltaram e a janela diz quantas.
 */
export function EstornarBaixaDialog({
  osId,
  saidas,
  osEncerrada,
  onFechar,
}: {
  osId: string;
  saidas: SaidaParaEstornar[];
  osEncerrada: boolean;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const [desmarcadas, setDesmarcadas] = useState<ReadonlySet<string>>(new Set());
  const [motivo, setMotivo] = useState("");
  const escolhidas = saidas.filter((s) => !desmarcadas.has(s.id));

  const estornar = useMutation({
    mutationFn: async () => {
      let feitas = 0;
      for (const s of escolhidas) {
        const { error } = await supabase.rpc("estornar_baixa_estoque_os", {
          p_movimentacao_origem_id: s.id,
          p_motivo: motivo.trim(),
        });
        if (error) {
          const antes = feitas > 0 ? `${feitas} material(is) já voltaram ao estoque. ` : "";
          throw new Error(
            `${antes}${s.material}: ${mensagemErro(error, "não foi possível estornar")}`,
          );
        }
        feitas += 1;
      }
      return feitas;
    },
    onSuccess: (n) => {
      toast.success(`${n} material(is) de volta ao estoque`);
      onFechar();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível estornar."),
    onSettled: () => {
      for (const chave of [
        "os",
        "historico-estoque",
        "os-materiais",
        "resultado-os",
        "historico-os",
        "baixa-preview",
      ]) {
        void qc.invalidateQueries({ queryKey: [chave, osId] });
      }
    },
  });

  return (
    <Dialog open onOpenChange={(o) => !o && !estornar.isPending && onFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Estornar baixa de estoque</DialogTitle>
          <DialogDescription>
            {depoisDoEstorno(escolhidas.length === saidas.length, osEncerrada)}
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {saidas.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-3 rounded-md border border-border px-3 py-2"
            >
              <Checkbox
                id={`estornar-${s.id}`}
                checked={!desmarcadas.has(s.id)}
                disabled={estornar.isPending}
                onCheckedChange={(marcada) =>
                  setDesmarcadas((atual) => {
                    const nova = new Set(atual);
                    if (marcada === true) nova.delete(s.id);
                    else nova.add(s.id);
                    return nova;
                  })
                }
              />
              <Label
                htmlFor={`estornar-${s.id}`}
                className="flex flex-1 justify-between gap-3 font-normal"
              >
                <span>{s.material}</span>
                <span className="tabular-nums text-muted-foreground">{s.quantidade}</span>
              </Label>
            </li>
          ))}
        </ul>
        <div className="space-y-2">
          <Label htmlFor="estornar-motivo">Motivo</Label>
          <Textarea
            id="estornar-motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: a medida da lona foi digitada errada"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={estornar.isPending} onClick={onFechar}>
            Cancelar
          </Button>
          <Button
            disabled={escolhidas.length === 0 || !motivo.trim() || estornar.isPending}
            onClick={() => estornar.mutate()}
          >
            {estornar.isPending ? "Estornando…" : `Estornar ${escolhidas.length} material(is)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
