import { useEffect, useState } from "react";
import { PackageCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { mensagemErro } from "@/lib/erros";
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
import { AvisoDeContaParecida, ContaDaCompra } from "@/components/compras/conta-da-compra";
import {
  contaParaOBanco,
  contaParecidaDoErro,
  problemasDaConta,
  type ContaParecida,
  type EscolhaDaConta,
  type RespostaDaParecida,
} from "@/domain/fornecedores/conta-da-compra";
import { hojeBr } from "@/lib/hoje-br";
import {
  conferirRecebimento,
  faltaReceber,
  nomeDoItem,
  numeroDoCampo,
  recebimentoCompleto,
  ROTULO_STATUS,
  unidadeDoItem,
  valorDoRecebimento,
  type LinhaDeRecebimento,
  type PedidoDeCompra,
  type StatusDoPedido,
} from "@/components/compras/pedido";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const qtd = (v: unknown) => Number(v ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 4 });

/**
 * Receber o pedido: o que chegou entra no estoque.
 *
 * NÃO é um segundo caminho de estoque. `receber_pedido_compra` passa cada item
 * por `receber_item_compra`, que chama `registrar_entrada_material` — a mesma
 * entrada da tela de Materiais: cria o lote, grava a movimentação e recalcula
 * o custo médio. Tudo ou nada: se um item for recusado, nenhum entra.
 *
 * Vem preenchido com tudo o que falta, porque o caso comum é chegar tudo. O
 * que não veio, zera — recebimento parcial é a regra.
 *
 * O que chegou vira também a conta a pagar (22/12/2026), na mesma transação:
 * antes alguém digitava a despesa de novo no Caixa.
 */
export function ReceberPedidoDialog({
  pedido,
  podeVerCusto,
  onOpenChange,
  onRecebido,
}: {
  pedido: PedidoDeCompra | null;
  podeVerCusto: boolean;
  onOpenChange: (v: boolean) => void;
  onRecebido: () => void;
}) {
  const [linhas, setLinhas] = useState<LinhaDeRecebimento[]>([]);
  const [nota, setNota] = useState("");
  const [problemas, setProblemas] = useState<string[]>([]);
  const [recebendo, setRecebendo] = useState(false);
  const [conta, setConta] = useState<EscolhaDaConta>({ lancar: true, vencimento: "", motivo: "" });
  const [totalDaNota, setTotalDaNota] = useState("");
  const [parecida, setParecida] = useState<ContaParecida | null>(null);

  useEffect(() => {
    if (!pedido) return;
    setLinhas(recebimentoCompleto(pedido.pedido_compra_itens));
    setNota("");
    setProblemas([]);
    setConta({ lancar: true, vencimento: hojeBr(), motivo: "" });
    setTotalDaNota("");
    setParecida(null);
  }, [pedido]);

  const itens = pedido?.pedido_compra_itens ?? [];
  const pendentes = itens.filter((i) => faltaReceber(i) > 0);

  function alterar(itemId: string, patch: Partial<LinhaDeRecebimento>) {
    setLinhas((atual) => atual.map((l) => (l.item_id === itemId ? { ...l, ...patch } : l)));
  }

  const somaDosItens = valorDoRecebimento(conferirRecebimento(linhas, itens).itens, itens);
  // Quem não vê custo não vê o total: as parcelas ficam sem valor e o banco divide.
  const totalDaCompra = podeVerCusto ? (numeroDoCampo(totalDaNota) ?? somaDosItens) : null;

  async function receber(resposta?: RespostaDaParecida) {
    if (!pedido) return;
    const conferido = conferirRecebimento(linhas, itens);
    const total = numeroDoCampo(totalDaNota);
    const achados = [...conferido.problemas, ...problemasDaConta(conta, totalDaCompra)];
    if (conta.lancar && (total === null ? totalDaNota.trim() !== "" : total <= 0)) {
      achados.push("O total da nota precisa ser maior que zero.");
    }
    setProblemas(achados);
    setParecida(null);
    if (achados.length > 0) return;

    setRecebendo(true);
    const recebidos = conferido.itens;
    const { data, error } = await (supabase.rpc as any)("receber_pedido_compra", {
      p_pedido_id: pedido.id,
      p_itens: recebidos,
      p_nota: nota.trim() || null,
      p_conta: contaParaOBanco(conta, resposta, total, totalDaCompra),
    });
    setRecebendo(false);

    if (error) {
      const jaLancada = contaParecidaDoErro(error);
      if (jaLancada) {
        setParecida(jaLancada);
        return;
      }
      const msg = mensagemErro(error, "Não foi possível receber o pedido.");
      setProblemas([msg]);
      toast.error(msg);
      return;
    }
    const r = (data ?? {}) as {
      itens_recebidos?: number;
      pedido_status?: StatusDoPedido;
      conta?: { acao: string; parcelas?: number } | null;
    };
    const situacao = r.pedido_status ? ROTULO_STATUS[r.pedido_status] : "atualizado";
    const parcelas = r.conta?.parcelas ?? 1;
    const lancada =
      r.conta?.acao !== "lancar"
        ? ""
        : parcelas > 1
          ? ` As ${parcelas} parcelas foram lançadas no contas a pagar.`
          : " A conta a pagar foi lançada.";
    toast.success(
      `${r.itens_recebidos ?? recebidos.length} item(ns) recebido(s). O pedido #${pedido.numero} agora está ${situacao}.${lancada}`,
    );
    onOpenChange(false);
    onRecebido();
  }

  return (
    <Dialog open={!!pedido} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5" /> Receber o pedido #{pedido?.numero}
          </DialogTitle>
          <DialogDescription>
            {pedido?.fornecedor} — o que chegar entra no estoque com lote, e o custo médio do
            material é recalculado. Zere o que não veio: fica pendente no pedido.
          </DialogDescription>
        </DialogHeader>

        {pendentes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nada pendente neste pedido.</p>
        ) : (
          <ul className="space-y-2">
            {pendentes.map((i) => {
              const l = linhas.find((x) => x.item_id === i.id);
              const unidade = unidadeDoItem(i);
              return (
                <li
                  key={i.id}
                  className="grid grid-cols-2 gap-2 rounded-md border border-border/60 p-3 sm:grid-cols-[minmax(0,1fr)_120px_130px] sm:items-end"
                >
                  <div className="col-span-2 sm:col-span-1">
                    <div className="font-medium">{nomeDoItem(i)}</div>
                    <div className="text-xs text-muted-foreground">
                      faltam {qtd(faltaReceber(i))} {unidade}
                      {!i.material_id && " · brinde da OS, não entra no estoque"}
                      {podeVerCusto && <> · pedido a {brl(Number(i.custo_unitario))}</>}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`chegou-${i.id}`} className="text-xs text-muted-foreground">
                      Chegou ({unidade})
                    </Label>
                    <Input
                      id={`chegou-${i.id}`}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={l?.quantidade ?? ""}
                      onChange={(e) => alterar(i.id, { quantidade: e.target.value })}
                      className="h-11 md:h-9"
                    />
                  </div>
                  {podeVerCusto && (
                    <div className="space-y-1">
                      <Label
                        htmlFor={`nota-custo-${i.id}`}
                        className="text-xs text-muted-foreground"
                      >
                        Custo da nota
                      </Label>
                      {/* O preço da nota manda sobre o do pedido: é ele que entra no
                          custo médio, e é por ele que a gráfica pagou. */}
                      <Input
                        id={`nota-custo-${i.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        placeholder={String(Number(i.custo_unitario))}
                        value={l?.custo_unitario ?? ""}
                        onChange={(e) => alterar(i.id, { custo_unitario: e.target.value })}
                        className="h-11 md:h-9"
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {podeVerCusto && pendentes.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Custo da nota em branco usa o custo do pedido. Se a nota veio diferente, informe o valor
            real.
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="receber-nota">Nota fiscal</Label>
          <Input
            id="receber-nota"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Número da NF (opcional)"
            className="h-11 md:h-9"
          />
          <p className="text-xs text-muted-foreground">
            Vai para o histórico de movimentações junto com o número do pedido.
          </p>
        </div>

        {pendentes.length > 0 && (
          <ContaDaCompra escolha={conta} onEscolha={setConta} total={totalDaCompra}>
            {podeVerCusto && (
              <div className="space-y-1.5">
                <Label htmlFor="receber-total">Total da nota</Label>
                <Input
                  id="receber-total"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={totalDaNota}
                  onChange={(e) => setTotalDaNota(e.target.value)}
                  placeholder={somaDosItens.toFixed(2)}
                  className="h-11 md:h-9"
                />
                <p className="text-xs text-muted-foreground">
                  Em branco, vale a soma dos itens ({brl(somaDosItens)}). Informe se a nota teve
                  frete ou desconto.
                </p>
              </div>
            )}
          </ContaDaCompra>
        )}

        {parecida && (
          <AvisoDeContaParecida conta={parecida} ocupado={recebendo} onResponder={receber} />
        )}

        {problemas.length > 0 && (
          <ul
            role="alert"
            className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm"
          >
            {problemas.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            className="h-11 md:h-9"
            disabled={recebendo || pendentes.length === 0}
            onClick={() => receber()}
          >
            {recebendo ? "Recebendo…" : "Receber e dar entrada"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
