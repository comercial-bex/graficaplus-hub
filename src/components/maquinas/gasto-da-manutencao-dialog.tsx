import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { currency } from "@/lib/module-data";
import { mensagemErro } from "@/lib/erros";
import { hojeBr } from "@/lib/hoje-br";

export interface ManutencaoComGasto {
  id: string;
  titulo: string;
  /** Já concluída: aqui só entra o gasto que chegou depois. */
  concluida: boolean;
}

/**
 * Concluir a manutenção (ou lançar depois o gasto dela). O gasto vira conta a pagar em aberto, e a
 * saída no Caixa só nasce quando o financeiro paga a conta. Se a despesa já entrou por outro caminho
 * (reembolso, compra, conta digitada), a pessoa diz aqui e nenhuma conta nova é criada: senão a mesma
 * despesa sairia duas vezes.
 */
export function GastoDaManutencaoDialog({
  manutencao,
  onFechar,
  onSalvo,
}: {
  manutencao: ManutencaoComGasto;
  onFechar: () => void;
  onSalvo: () => void;
}) {
  const [valor, setValor] = useState("");
  const [fornecedor, setFornecedor] = useState("");
  const [vencimento, setVencimento] = useState(hojeBr());
  const [destino, setDestino] = useState<"conta" | "ja_lancado">("conta");

  const numero = valor.trim() === "" ? null : Number(valor);
  const temGasto = numero != null && numero > 0;
  const gerarConta = destino === "conta";
  const valido =
    numero != null &&
    Number.isFinite(numero) &&
    numero >= 0 &&
    (temGasto || !manutencao.concluida) &&
    (!temGasto || !gerarConta || vencimento !== "");

  const salvar = useMutation({
    mutationFn: async () => {
      const args = {
        p_id: manutencao.id,
        p_valor: numero ?? 0,
        p_fornecedor: fornecedor.trim(),
        p_gerar_conta: gerarConta,
        // Sem conta a pagar a data não é usada; vai a de hoje para o campo nunca ir vazio.
        p_vencimento: vencimento || hojeBr(),
      };
      const { error } = manutencao.concluida
        ? await supabase.rpc("manutencao_lancar_gasto", args)
        : await supabase.rpc("manutencao_concluir", args);
      if (error) throw error;
    },
    onSuccess: () => {
      const inicio = manutencao.concluida ? "Gasto registrado." : "Manutenção concluída. A máquina está livre na agenda.";
      toast.success(
        temGasto && gerarConta
          ? `${inicio} Conta a pagar de ${currency(numero ?? 0)} criada em Caixa e contas a pagar.`
          : inicio,
      );
      onSalvo();
      onFechar();
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && !salvar.isPending && onFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{manutencao.concluida ? "Lançar gasto" : "Concluir manutenção"}</DialogTitle>
          <DialogDescription>{manutencao.titulo}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="gasto-valor">Quanto custou (R$) *</Label>
            <Input
              id="gasto-valor"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
            {!manutencao.concluida && (
              <p className="mt-1 text-xs text-muted-foreground">
                Sem gasto, escreva 0. Se a nota ainda vai chegar, escreva 0 e use "Lançar gasto" depois.
              </p>
            )}
          </div>
          {temGasto && (
            <>
              <div>
                <Label htmlFor="gasto-destino">Esse gasto já foi lançado?</Label>
                <Select value={destino} onValueChange={(v) => setDestino(v as "conta" | "ja_lancado")}>
                  <SelectTrigger id="gasto-destino">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conta">Ainda não: criar conta a pagar</SelectItem>
                    <SelectItem value="ja_lancado">Já: reembolso, compra ou outra conta</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {gerarConta && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="gasto-fornecedor">Fornecedor ou técnico</Label>
                    <Input id="gasto-fornecedor" value={fornecedor} onChange={(e) => setFornecedor(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="gasto-vencimento">Vencimento *</Label>
                    <Input
                      id="gasto-vencimento"
                      type="date"
                      value={vencimento}
                      onChange={(e) => setVencimento(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={salvar.isPending} onClick={onFechar}>
            Voltar
          </Button>
          <Button disabled={!valido || salvar.isPending} onClick={() => salvar.mutate()}>
            {manutencao.concluida ? "Lançar gasto" : "Concluir"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
