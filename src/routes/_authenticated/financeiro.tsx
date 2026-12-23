import { idsEstornados, situacaoDoEstorno, totalRecebido } from "@/domain/financeiro/pagamentos-validos";
import { emAbertoDaOs } from "@/domain/financeiro/contas-a-receber-filtros";
import { hojeBr } from "@/lib/hoje-br";
import { lerContasAReceber } from "@/lib/contas-a-receber-leitura";
import { LinkDoRegistro } from "@/components/relacionados/link-do-registro";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fromFinancialView } from "@/lib/supabase-financial-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, CheckCircle2 , Undo2} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { ComissoesPanel } from "@/components/financeiro/comissoes-panel";
import { MetasPanel } from "@/components/financeiro/metas-panel";
import { Textarea } from "@/components/ui/textarea";
import { mensagemErro } from "@/lib/erros";
import { invalidarPainelDoCaixa } from "@/lib/invalidar-caixa";

import { DicaIcone } from "@/components/bex/Dica";
import { dicaCampo, dicaTela } from "@/lib/dicas";
import { formatBRL } from "@/lib/produtos-catalogo";
import { Carregando } from "@/components/bex/Carregando";
export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — BEX PRINT OS" }] }),
  component: FinanceiroPage,
});

const dinheiro = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => d.slice(0, 10).split("-").reverse().join("/");
const statusVariant: Record<string, any> = {
  pago: "default",
  pendente: "outline",
  atrasado: "destructive",
  cancelado: "secondary",
};

function FinanceiroPage() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  // As mesmas chaves que o banco cobra: registrar pede pagamentos.create,
  // marcar pago pede pagamentos.confirm, estornar pede pagamentos.reverse. Ver
  // o financeiro (financeiro.read) não basta para nenhum dos três.
  const podeLancar = hasPermission("pagamentos.create");
  const podeDarBaixa = hasPermission("pagamentos.confirm");
  const podeEstornar = hasPermission("pagamentos.reverse");
  const [estorno, setEstorno] = useState<any | null>(null);
  const [motivoEstorno, setMotivoEstorno] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    os_id: "",
    valor: "",
    data_vencimento: "",
    forma_pagamento: "pix",
    parcela: "1",
    total_parcelas: "1",
  });

  const { data: pagamentos = [], isLoading } = useQuery({
    queryKey: ["pagamentos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pagamentos")
        .select("*, ordens_servico(numero, titulo, cliente_id, clientes(nome))")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: oss = [] } = useQuery({
    queryKey: ["os-select-fin"],
    queryFn: async () => {
      const { data } = await fromFinancialView("ordens_servico", true)
        .select("id, numero, titulo, cliente_nome")
        .order("numero", { ascending: false })
        .limit(200);
      return data ?? [];
    },
  });

  const today = hojeBr();
  const estornados = idsEstornados(pagamentos as any[]);
  const recebido = totalRecebido(pagamentos as any[]);
  // "A receber" e "Atrasado" vêm das parcelas das contas, a mesma leitura da tela Contas a receber. Antes somavam só
  // pagamento digitado como pendente, e o cartão dizia R$ 0,00 com parcela vencida na tela ao lado (22/12/2026).
  const contas = useQuery({ queryKey: ["contas-a-receber", "relacionados"], queryFn: lerContasAReceber });
  const totalPendente = (contas.data ?? []).reduce((s, c) => s + Number(c.a_receber), 0);
  const totalAtrasado = (contas.data ?? []).reduce((s, c) => s + Number(c.vencido), 0);
  // "Registrar pagamento" grava o valor solto: não baixa a parcela. Se a OS já tem conta em aberto, o dinheiro entra
  // e a cobrança continua cheia (visto em 23/12/2026). O caminho certo é o "Dar baixa" da conta.
  const abertoDaOs = emAbertoDaOs(contas.data ?? [], form.os_id);
  const naoLeu = contas.isError ? "não consegui ler" : contas.isLoading ? "…" : null;

  // Trava contra o segundo toque (21/10/2026): o "Novo orçamento" sem trava gerou
  // #93 e #94 com 0,08 s de diferença, e o "Novo cliente" a YRLEN ×5. Aqui
  // seria o mesmo pagamento duas vezes. A ref barra o toque antes do botão redesenhar.
  const gravandoRef = useRef(false);
  const [gravando, setGravando] = useState(false);
  async function handleCreate() {
    if (gravandoRef.current) return;
    gravandoRef.current = true;
    setGravando(true);
    try {
      await handleCreateSemTrava();
    } finally {
      gravandoRef.current = false;
      setGravando(false);
    }
  }

  async function handleCreateSemTrava() {
    if (!form.os_id || !form.valor) return toast.error("OS e valor são obrigatórios");
    const { error } = await supabase.from("pagamentos").insert({
      os_id: form.os_id,
      valor: parseFloat(form.valor),
      data_vencimento: form.data_vencimento || null,
      forma_pagamento: form.forma_pagamento,
      parcela: parseInt(form.parcela),
      total_parcelas: parseInt(form.total_parcelas),
      status: "pendente",
    });
    if (error) return toast.error(mensagemErro(error));
    toast.success("Pagamento registrado");
    setOpen(false);
    setForm({
      os_id: "",
      valor: "",
      data_vencimento: "",
      forma_pagamento: "pix",
      parcela: "1",
      total_parcelas: "1",
    });
    qc.invalidateQueries({ queryKey: ["pagamentos"] });
    qc.invalidateQueries({ queryKey: ["contas-a-receber"] });
    invalidarPainelDoCaixa(qc);
  }

  /**
   * Estorno de pagamento.
   *
   * Confirmar já existia; desfazer, não. Um lançamento errado só saía do
   * sistema por SQL — e a função `estornar_pagamento` estava pronta e sem
   * chamador desde sempre.
   *
   * O motivo é obrigatório de propósito: estorno sem justificativa transforma o
   * histórico financeiro em algo que não dá para auditar. Quem confere depois
   * precisa saber se foi engano de digitação, devolução ou cancelamento.
   */
  async function estornar() {
    if (!estorno || !motivoEstorno.trim()) return;
    const { error } = await (supabase.rpc as any)("estornar_pagamento", {
      p_pagamento_id: estorno.id,
      p_motivo: motivoEstorno.trim(),
    });
    if (error) return toast.error(error.message);
    toast.success("Pagamento estornado");
    setEstorno(null);
    setMotivoEstorno("");
    qc.invalidateQueries({ queryKey: ["pagamentos"] });
    qc.invalidateQueries({ queryKey: ["contas-a-receber"] });
    invalidarPainelDoCaixa(qc);
    qc.invalidateQueries({ queryKey: ["fluxo-caixa"] });
  }

  async function marcarPago(p: any) {
    const { error } = await (supabase.rpc as any)("confirmar_pagamento_registrado", {
      p_pagamento_id: p.id,
      p_data: today,
      p_referencia_externa: null,
    });
    if (error) return toast.error(mensagemErro(error));
    toast.success("Pagamento confirmado");
    qc.invalidateQueries({ queryKey: ["pagamentos"] });
    qc.invalidateQueries({ queryKey: ["contas-a-receber"] });
    invalidarPainelDoCaixa(qc);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Financeiro</h1>
            <DicaIcone texto={dicaTela("/financeiro")} rotulo="Financeiro" lado="bottom" className="h-5 w-5" />
          </div>
          <p className="text-muted-foreground">Pagamentos e recebimentos</p>
          {!podeLancar && !podeDarBaixa && (
            <p className="text-sm text-muted-foreground">Lançar e dar baixa é com o financeiro.</p>
          )}
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          {/* Sem o gatilho o diálogo nunca abre: quem não lança não vê o botão. */}
          {podeLancar && (
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" /> Registrar pagamento
              </Button>
            </DialogTrigger>
          )}
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo pagamento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fin-6-os" className="flex items-center gap-1.5">OS *<DicaIcone texto={dicaCampo("/financeiro", "OS *")} rotulo="OS *" /></Label>
                <Select value={form.os_id} onValueChange={(v) => setForm({ ...form, os_id: v })}>
                  <SelectTrigger id="fin-6-os">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {oss.map((o: any) => (
                      <SelectItem key={o.id} value={o.id}>
                        #{o.numero} — {o.titulo} ({o.cliente_nome})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {abertoDaOs > 0 && (
                  <div role="alert" className="space-y-2 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
                    <p>
                      Esta OS já tem {dinheiro(abertoDaOs)} em aberto. Para receber esse valor, use "Dar baixa": registrar
                      por aqui não diminui a cobrança.
                    </p>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/a-receber" search={{ os: form.os_id }}>
                        Ir para Dar baixa
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="fin-5-valor-r" className="flex items-center gap-1.5">Valor (R$) *<DicaIcone texto={dicaCampo("/financeiro", "Valor (R$) *")} rotulo="Valor (R$) *" /></Label>
                  <Input id="fin-5-valor-r"
                    type="number"
                    step="0.01"
                    value={form.valor}
                    onChange={(e) => setForm({ ...form, valor: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fin-4-vencimento" className="flex items-center gap-1.5">Vencimento<DicaIcone texto={dicaCampo("/financeiro", "Vencimento")} rotulo="Vencimento" /></Label>
                  <Input id="fin-4-vencimento"
                    type="date"
                    value={form.data_vencimento}
                    onChange={(e) => setForm({ ...form, data_vencimento: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="fin-3-forma" className="flex items-center gap-1.5">Forma<DicaIcone texto={dicaCampo("/financeiro", "Forma")} rotulo="Forma" /></Label>
                  <Select
                    value={form.forma_pagamento}
                    onValueChange={(v) => setForm({ ...form, forma_pagamento: v })}
                  >
                    <SelectTrigger id="fin-3-forma">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pix">PIX</SelectItem>
                      <SelectItem value="dinheiro">Dinheiro</SelectItem>
                      <SelectItem value="cartao">Cartão</SelectItem>
                      <SelectItem value="boleto">Boleto</SelectItem>
                      <SelectItem value="transferencia">Transferência</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fin-2-parcela" className="flex items-center gap-1.5">Parcela<DicaIcone texto={dicaCampo("/financeiro", "Parcela")} rotulo="Parcela" /></Label>
                  <Input id="fin-2-parcela"
                    type="number"
                    min="1"
                    value={form.parcela}
                    onChange={(e) => setForm({ ...form, parcela: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fin-1-total-parcelas" className="flex items-center gap-1.5">Total parcelas<DicaIcone texto={dicaCampo("/financeiro", "Total parcelas")} rotulo="Total parcelas" /></Label>
                  <Input id="fin-1-total-parcelas"
                    type="number"
                    min="1"
                    value={form.total_parcelas}
                    onChange={(e) => setForm({ ...form, total_parcelas: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreate} disabled={gravando}>
                {gravando ? "Registrando…" : "Registrar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Recebido</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{dinheiro(recebido)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">A receber</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{naoLeu ?? dinheiro(totalPendente)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Atrasado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{naoLeu ?? dinheiro(totalAtrasado)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>OS</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Parcela</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={7} className="py-2">
                    <Carregando />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && pagamentos.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Nenhum pagamento
                  </TableCell>
                </TableRow>
              )}
              {pagamentos.map((p: any) => {
                const atrasado =
                  p.status !== "pago" && p.data_vencimento && p.data_vencimento < today;
                const estorno_ = situacaoDoEstorno(p, estornados);
                const status = estorno_ === "estornado" ? "estornado" : atrasado ? "atrasado" : p.status;
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <LinkDoRegistro tipo="os" id={p.ordens_servico?.numero ? p.os_id : null}>
                        #{p.ordens_servico?.numero}
                      </LinkDoRegistro>
                    </TableCell>
                    <TableCell>
                      <LinkDoRegistro
                        tipo="cliente"
                        id={p.ordens_servico?.clientes?.nome ? p.ordens_servico.cliente_id : null}
                      >
                        {p.ordens_servico?.clientes?.nome}
                      </LinkDoRegistro>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{dinheiro(Number(p.valor))}</TableCell>
                    <TableCell>
                      {p.parcela}/{p.total_parcelas}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {/* Uma coluna só: com duas, o botão da última saía cortado em telas menores. */}
                      {p.data_pagamento && <div>pago {dataBR(p.data_pagamento)}</div>}
                      {p.data_vencimento && (
                        <div className={p.data_pagamento ? "text-muted-foreground" : undefined}>
                          vence {dataBR(p.data_vencimento)}
                        </div>
                      )}
                      {!p.data_pagamento && !p.data_vencimento && "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[status] ?? "outline"}>{status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {estorno_ ? (
                        <span className="text-xs text-muted-foreground">
                          {estorno_ === "linha_de_estorno" ? "estorno" : "estornado"}
                        </span>
                      ) : p.status !== "pago" ? (
                        podeDarBaixa && (
                          <Button size="sm" variant="outline" onClick={() => marcarPago(p)}>
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Marcar pago
                          </Button>
                        )
                      ) : (
                        podeEstornar && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEstorno(p);
                              setMotivoEstorno("");
                            }}
                          >
                            <Undo2 className="h-3 w-3 mr-1" /> Estornar
                          </Button>
                        )
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {/* Comissões de quem trouxe cada venda — geradas quando a OS é paga. */}
      <MetasPanel />
      <ComissoesPanel />

      <Dialog open={!!estorno} onOpenChange={(o) => !o && setEstorno(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Estornar pagamento</DialogTitle>
            <DialogDescription>
              {estorno
                ? `${formatBRL(Number(estorno.valor))} da OS #${estorno.ordens_servico?.numero ?? "—"}. O valor volta a constar como pendente.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="motivo-estorno">Por que está estornando? *</Label>
            <Textarea
              id="motivo-estorno"
              rows={3}
              value={motivoEstorno}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setMotivoEstorno(e.target.value)}
              placeholder="Erro de digitação · devolução ao cliente · cobrança cancelada"
            />
            <p className="text-xs text-muted-foreground">
              Estorno sem justificativa deixa o histórico financeiro impossível de auditar.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEstorno(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={!motivoEstorno.trim()} onClick={estornar}>
              Estornar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
