import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type {
  ContaParecida,
  EscolhaDaConta,
  RespostaDaParecida,
} from "@/domain/fornecedores/conta-da-compra";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

/** O quadro "Conta a pagar" do recebimento do pedido e do registro da compra. */
export function ContaDaCompra({
  escolha,
  onEscolha,
  children,
}: {
  escolha: EscolhaDaConta;
  onEscolha: (e: EscolhaDaConta) => void;
  /** Campo extra ao lado do vencimento (o total da nota, no recebimento). */
  children?: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-md border p-3" aria-label="Conta a pagar">
      <div className="flex items-center gap-3">
        <Switch
          id="compra-lanca-conta"
          checked={escolha.lancar}
          onCheckedChange={(v) => onEscolha({ ...escolha, lancar: v })}
        />
        <Label htmlFor="compra-lanca-conta">Lançar no contas a pagar</Label>
      </div>
      {escolha.lancar ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="compra-vencimento">Vencimento</Label>
              <Input
                id="compra-vencimento"
                type="date"
                value={escolha.vencimento}
                onChange={(e) => onEscolha({ ...escolha, vencimento: e.target.value })}
                className="h-11 md:h-9"
              />
            </div>
            {children}
          </div>
          <p className="text-xs text-muted-foreground">
            A conta entra em aberto no Caixa. Mesmo que já tenha sido paga, é o financeiro que
            confirma, em Pagar.
          </p>
        </>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="compra-sem-conta">Por que não gera conta?</Label>
          <Input
            id="compra-sem-conta"
            value={escolha.motivo}
            onChange={(e) => onEscolha({ ...escolha, motivo: e.target.value })}
            placeholder="Ex.: paga pela Agência, amostra grátis"
            className="h-11 md:h-9"
          />
        </div>
      )}
    </section>
  );
}

/** O banco achou uma conta que pode ser desta compra: só a pessoa sabe se é. */
export function AvisoDeContaParecida({
  conta,
  ocupado,
  onResponder,
}: {
  conta: ContaParecida;
  ocupado: boolean;
  onResponder: (r: RespostaDaParecida) => void;
}) {
  return (
    <div
      role="alert"
      className="space-y-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
    >
      <p className="flex gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
        <span>
          Já existe uma conta de {brl(conta.valor)} deste fornecedor: {conta.descricao}, vencimento{" "}
          {dia(conta.vencimento)}
          {conta.paga ? ", já paga" : ""}. É a mesma compra? Nada foi gravado ainda.
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className="h-11 md:h-8"
          disabled={ocupado}
          onClick={() => onResponder({ mesma: conta.conta_id })}
        >
          É a mesma: usar essa conta
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-11 md:h-8"
          disabled={ocupado}
          onClick={() => onResponder({ outra: true })}
        >
          É outra compra: lançar mais uma
        </Button>
      </div>
    </div>
  );
}
