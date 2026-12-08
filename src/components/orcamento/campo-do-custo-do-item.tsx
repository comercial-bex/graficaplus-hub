import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { rotuloDaOrigemDoCusto, type contaDoCustoDoItem, type CustoDigitado } from "@/domain/orcamentos/custo-do-item";

type Mudanca = {
  custo_digitado: CustoDigitado;
  custo_unitario?: string;
  custo_m2?: string;
  origem_calculo: string;
  custo_previsto: null;
  margem_prevista: null;
};

/** Digitar ou voltar ao cadastro: o que a calculadora tinha previsto deixa de valer. */
const SEM_CALCULADORA = { origem_calculo: "manual", custo_previsto: null, margem_prevista: null } as const;

/**
 * O custo do item no formulário (só para quem vê custo): o campo, de onde o número vem e o caminho de
 * volta para o custo do cadastro. Fica dentro da grade de 12 colunas dos preços; a linha da origem vai
 * para baixo de todos os campos, para não desalinhá-los.
 */
export function CampoDoCustoDoItem({
  conta,
  onCalcular,
  onMudar,
}: {
  conta: ReturnType<typeof contaDoCustoDoItem>;
  onCalcular: () => void;
  onMudar: (mudanca: Mudanca) => void;
}) {
  return (
    <>
      <div className="col-span-6 md:col-span-3">
        <div className="flex items-center justify-between gap-1">
          <Label htmlFor="item-custo-un">{conta.porArea ? "Custo/m²" : "Custo un."}</Label>
          {/* Material, máquina e mão de obra viram custo com a conta à vista. */}
          <button type="button" className="text-base text-link hover:underline" onClick={onCalcular}>
            calcular
          </button>
        </div>
        <Input
          id="item-custo-un"
          type="number"
          step="0.01"
          inputMode="decimal"
          value={conta.noCampo}
          onChange={(e) =>
            onMudar({
              ...SEM_CALCULADORA,
              ...(conta.porArea ? { custo_m2: e.target.value } : { custo_unitario: e.target.value, custo_m2: "" }),
              custo_digitado: "manual",
            })
          }
        />
      </div>
      {conta.mostrarOrigem && (
        <div className="col-span-12 order-last flex items-center gap-3 flex-wrap" data-testid="origem-do-custo">
          <span className="text-base text-foreground">{rotuloDaOrigemDoCusto(conta.origem)}</span>
          {conta.podeUsarDoProduto && (
            <Button type="button" variant="outline" className="text-base" onClick={() => onMudar({ ...SEM_CALCULADORA, custo_digitado: conta.aoUsarDoProduto })}>
              Usar o custo do produto
            </Button>
          )}
        </div>
      )}
    </>
  );
}
