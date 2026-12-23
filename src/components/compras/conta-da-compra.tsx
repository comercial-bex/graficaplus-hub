import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  MAXIMO_DE_PARCELAS,
  parcelasMensais,
  valoresDasParcelas,
  type ContaParecida,
  type EscolhaDaConta,
  type ParcelaDaConta,
  type RespostaDaParecida,
} from "@/domain/fornecedores/conta-da-compra";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

/** O quadro "Conta a pagar" do recebimento do pedido e do registro da compra. */
export function ContaDaCompra({
  escolha,
  onEscolha,
  total,
  children,
}: {
  escolha: EscolhaDaConta;
  onEscolha: (e: EscolhaDaConta) => void;
  /** O total da compra, para mostrar o valor das parcelas; null para quem não vê custo (o banco divide por igual). */
  total: number | null;
  /** Campo extra ao lado do vencimento (o total da nota, no recebimento). */
  children?: ReactNode;
}) {
  const parcelas = escolha.parcelas ?? [];
  const parcelada = parcelas.length > 1;
  const valores = parcelada ? valoresDasParcelas(parcelas, total) : null;
  const mudaParcela = (i: number, campos: Partial<ParcelaDaConta>) =>
    onEscolha({
      ...escolha,
      parcelas: parcelas.map((p, j) => (j === i ? { ...p, ...campos } : p)),
    });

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
              <Label htmlFor="compra-parcelas">Pagamento</Label>
              <Select
                value={String(parcelada ? parcelas.length : 1)}
                onValueChange={(v) =>
                  onEscolha({
                    ...escolha,
                    parcelas: parcelasMensais(Number(v), escolha.vencimento, parcelas),
                  })
                }
              >
                <SelectTrigger id="compra-parcelas" className="h-11 md:h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: MAXIMO_DE_PARCELAS }, (_, i) => (
                    <SelectItem key={i} value={String(i + 1)}>
                      {i === 0 ? "Uma vez só" : `${i + 1} parcelas`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="compra-vencimento">
                {parcelada ? "Vencimento da primeira" : "Vencimento"}
              </Label>
              <Input
                id="compra-vencimento"
                type="date"
                value={escolha.vencimento}
                onChange={(e) =>
                  onEscolha({
                    ...escolha,
                    vencimento: e.target.value,
                    parcelas: parcelasMensais(parcelas.length, e.target.value, parcelas),
                  })
                }
                className="h-11 md:h-9"
              />
            </div>
            {children}
          </div>
          {parcelada && (
            <div className="space-y-2">
              <ol className="space-y-2" aria-label="Parcelas">
                {parcelas.map((p, i) => (
                  <li
                    key={i}
                    className="grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2"
                  >
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {i + 1}/{parcelas.length}
                    </span>
                    {i === 0 ? (
                      <span className="px-3 text-sm tabular-nums">
                        {p.vencimento ? dia(p.vencimento) : "sem data"}
                      </span>
                    ) : (
                      <Input
                        type="date"
                        aria-label={`Vencimento da parcela ${i + 1}`}
                        value={p.vencimento}
                        onChange={(e) => mudaParcela(i, { vencimento: e.target.value })}
                        className="h-11 md:h-9"
                      />
                    )}
                    {total != null && (
                      <Input
                        inputMode="decimal"
                        aria-label={`Valor da parcela ${i + 1}`}
                        value={p.valor}
                        placeholder={valores?.[i].toFixed(2).replace(".", ",")}
                        onChange={(e) => mudaParcela(i, { valor: e.target.value })}
                        className="h-11 md:h-9"
                      />
                    )}
                  </li>
                ))}
              </ol>
              <p className="text-xs text-muted-foreground">
                Cada parcela vira uma conta.{" "}
                {total != null
                  ? "Valor em branco divide por igual o que falta."
                  : "O total é dividido por igual."}
              </p>
            </div>
          )}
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
          {conta.paga ? ", já paga" : ""}.{" "}
          {conta.so_parcela
            ? "Ela tem o valor e o vencimento de uma destas parcelas. Se as parcelas já foram lançadas à mão, desligue “Lançar no contas a pagar” e diga isso no motivo."
            : "É a mesma compra?"}{" "}
          Nada foi gravado ainda.
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        {!conta.so_parcela && (
          <Button
            type="button"
            size="sm"
            className="h-11 md:h-8"
            disabled={ocupado}
            onClick={() => onResponder({ mesma: conta.conta_id })}
          >
            É a mesma: usar essa conta
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-11 md:h-8"
          disabled={ocupado}
          onClick={() => onResponder({ outra: true })}
        >
          {conta.so_parcela
            ? "É outra compra: lançar as parcelas"
            : "É outra compra: lançar mais uma"}
        </Button>
      </div>
    </div>
  );
}
