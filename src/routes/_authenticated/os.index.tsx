import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fromFinancialView } from "@/lib/supabase-financial-views";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { StatusChip } from "@/components/bex/StatusChip";
import { KpiCard } from "@/components/bex/KpiCard";
import { DataPanel } from "@/components/bex/DataPanel";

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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { rotuloDe } from "@/domain/os/etapas";
import { formatarData } from "@/domain/os/prazo";

import {
  osEstaAberta,
  osEstaEmProducao,
  osFoiEntregue,
} from "@/domain/os/etapas";
import { DicaIcone } from "@/components/bex/Dica";
import { dicaTela } from "@/lib/dicas";
import { Carregando } from "@/components/bex/Carregando";
import { OrcamentosQueNaoViraramOs } from "@/components/os/orcamentos-que-nao-viraram-os";
import { NovaOsInterna } from "@/components/os/nova-os-interna";
import { ROTULO_DA_FINALIDADE, type FinalidadeDaOS } from "@/domain/os/finalidade";
export const Route = createFileRoute("/_authenticated/os/")({
  head: () => ({ meta: [{ title: "Ordens de Serviço — BEX PRINT OS" }] }),
  component: OSPage,
});

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// As palavras vêm do enum `status_os`, via domínio. A versão anterior comparava
// com "entregue", "concluida", "finalizada", "cancelada", "rascunho" e
// "aguardando" — nenhuma delas existe no banco, então todo cartão saía ciano e
// os KPIs de baixo contavam errado.
const toneOS = (status: string): "cyan" | "magenta" | "amber" | "muted" => {
  if (osFoiEntregue(status)) return "amber";
  if (status === "cancelado") return "magenta";
  if (status === "pausado") return "muted";
  return "cyan";
};

function OSPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const abrirOS = (id: string) => navigate({ to: "/os/$id", params: { id } });
  // Tudo que esta tela mostra de dinheiro é preço de venda (valor_total):
  // gate por canSeePrices e leitura pela view do nível. Custo/margem não
  // aparecem aqui, então canSeeFinancials não é usado.
  const { canSeePrices, nivelDeVisao } = useAuth();
  const [open, setOpen] = useState(false);
  const [buscaOS, setBuscaOS] = useState("");
  const [form, setForm] = useState({
    cliente_id: "",
    titulo: "",
    briefing: "",
    prazo_entrega: "",
    prioridade: "3",
    valor_total: "",
    // Como a peça sai da gráfica. Sem esta resposta o gatilho que abre a
    // entrega nunca dispara — a tabela de entregas estava com ZERO linhas
    // desde sempre, não por falta de entrega, mas por falta da pergunta.
    saida: "retirada" as "retirada" | "entrega" | "instalacao",
  });

  const { data: os = [], isLoading } = useQuery({
    queryKey: ["os-list", nivelDeVisao],
    queryFn: async () => {
      // `*` devolve só o que a view do nível tem; nunca nomear coluna aqui
      // (uma coluna que a view não tem derruba a consulta inteira em silêncio).
      const { data, error } = await fromFinancialView("ordens_servico", nivelDeVisao)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-select"],
    queryFn: async () => {
      // Sem o cliente da casa (23/10/2026): venda para ele não existe; o trabalho
      // interno tem o seu botão ("OS interna").
      // `interno` é coluna nova que o tipo gerado ainda não conhece.
      const { data } = await (supabase as any).from("clientes").select("id, nome").eq("interno", false).order("nome");
      return (data ?? []) as { id: string; nome: string }[];
    },
  });

  // A finalidade de cada OS (venda, mostruário, uso interno, reposição) vem de uma
  // view pequena, para não mexer nas três views grandes de OS.
  const { data: finalidades = new Map<string, { finalidade: FinalidadeDaOS; local: string | null }>() } = useQuery({
    queryKey: ["os-finalidades"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("os_finalidade_v")
        .select("id, finalidade, local_mostruario")
        .neq("finalidade", "venda");
      if (error) throw error;
      return new Map<string, { finalidade: FinalidadeDaOS; local: string | null }>(
        ((data ?? []) as { id: string; finalidade: FinalidadeDaOS; local_mostruario: string | null }[]).map((r) => [
          r.id,
          { finalidade: r.finalidade, local: r.local_mostruario },
        ]),
      );
    },
  });
  const [mostrar, setMostrar] = useState<"todas" | "vendas" | "internas">("todas");

  const osFiltradas = useMemo(() => {
    const termo = buscaOS.trim().toLowerCase();
    return (os as any[])
      .filter((o) => (mostrar === "todas" ? true : mostrar === "internas" ? finalidades.has(o.id) : !finalidades.has(o.id)))
      .filter(
        (o) =>
          !termo ||
          [o.numero, o.titulo, o.cliente_nome]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(termo)),
      );
  }, [os, buscaOS, mostrar, finalidades]);

  const kpisOS = useMemo(() => {
    const lista = os as any[];
    const abertas = lista.filter((o) => osEstaAberta(o.status));
    return {
      abertas: abertas.length,
      // `includes("producao")` pegava aguardando_producao, producao e
      // em_producao mas perdia as cinco máquinas — em_impressao, em_corte,
      // em_laser_cnc, em_3d, em_uv —, que é onde a peça de fato está.
      producao: lista.filter((o) => osEstaEmProducao(o.status)).length,
      entregues: lista.filter((o) => osFoiEntregue(o.status)).length,
      valorAberto: abertas.reduce((a, o) => a + Number(o.valor_total ?? 0), 0),
    };
  }, [os]);

  // Trava contra o segundo toque (21/10/2026): o "Novo orçamento" sem trava gerou
  // #93 e #94 com 0,08 s de diferença, e o "Novo cliente" a YRLEN ×5. Aqui
  // seria a mesma OS duas vezes. A ref barra o toque antes do botão redesenhar.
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
    if (!form.cliente_id || !form.titulo) return toast.error("Cliente e título são obrigatórios");
    const { data, error } = await supabase
      .from("ordens_servico")
      .insert({
        cliente_id: form.cliente_id,
        titulo: form.titulo,
        briefing: form.briefing || null,
        prazo_entrega: form.prazo_entrega || null,
        prioridade: parseInt(form.prioridade),
        valor_total: canSeePrices ? parseFloat(form.valor_total || "0") : 0,
        precisa_entrega: form.saida === "entrega",
        precisa_instalacao: form.saida === "instalacao",
      })
      .select("id, numero")
      .single();
    if (error) return toast.error(mensagemErro(error));
    toast.success(`OS #${data.numero} criada`);
    setOpen(false);
    setForm({
      cliente_id: "",
      titulo: "",
      briefing: "",
      prazo_entrega: "",
      prioridade: "3",
      valor_total: "",
      saida: "retirada",
    });
    qc.invalidateQueries({ queryKey: ["os-list"] });
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        ajuda={dicaTela("/os")}
        breadcrumb="Print OS · Produção"
        title="Ordens de Serviço"
        description="Acompanhe todas as OS da produção."
        actions={
          <>
          <NovaOsInterna />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              {/* Alvo de 44px no celular (equivale ao size="lg"); no desktop fica o padrão. */}
              <Button className="h-11 px-6 md:h-9 md:px-4">
                <Plus className="h-4 w-4 mr-2" /> Nova OS
              </Button>
            </DialogTrigger>

            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Nova Ordem de Serviço</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="oslista-7-cliente">Cliente *</Label>
                  <Select
                    value={form.cliente_id}
                    onValueChange={(v) => setForm({ ...form, cliente_id: v })}
                  >
                    <SelectTrigger id="oslista-7-cliente">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {clientes.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="oslista-6-titulo">Título *</Label>
                  <Input id="oslista-6-titulo"
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="oslista-5-briefing">Briefing</Label>
                  <Textarea id="oslista-5-briefing"
                    rows={3}
                    value={form.briefing}
                    onChange={(e) => setForm({ ...form, briefing: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="oslista-4-prazo-entrega">Prazo entrega</Label>
                    <Input id="oslista-4-prazo-entrega"
                      type="date"
                      value={form.prazo_entrega}
                      onChange={(e) => setForm({ ...form, prazo_entrega: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="oslista-3-prioridade">Prioridade</Label>
                    <Select
                      value={form.prioridade}
                      onValueChange={(v) => setForm({ ...form, prioridade: v })}
                    >
                      <SelectTrigger id="oslista-3-prioridade">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 — Urgente</SelectItem>
                        <SelectItem value="2">2 — Alta</SelectItem>
                        <SelectItem value="3">3 — Normal</SelectItem>
                        <SelectItem value="4">4 — Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {/* Uma pergunta, três destinos. Era caixinha de marcar, e
                    caixinha desmarcada não distingue "não precisa" de "ninguém
                    respondeu" — o mesmo zero disfarçado que deixou a agenda de
                    entrega vazia. Rádio obriga a escolha e já começa no caso
                    mais comum da casa, que é o cliente buscar no balcão. */}
                <div className="space-y-2">
                  <Label htmlFor="oslista-2-como-a-peca-sai">Como a peça sai *</Label>
                  <Select
                    value={form.saida}
                    onValueChange={(v: any) => setForm({ ...form, saida: v })}
                  >
                    <SelectTrigger id="oslista-2-como-a-peca-sai" className="h-11 md:h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="retirada">
                        <span className="font-medium">O cliente retira no balcão</span>
                      </SelectItem>
                      <SelectItem value="entrega">
                        <span className="font-medium">A gráfica entrega</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          abre a entrega na agenda quando a peça ficar pronta
                        </span>
                      </SelectItem>
                      <SelectItem value="instalacao">
                        <span className="font-medium">A gráfica instala no local</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          abre a instalação na agenda quando a peça ficar pronta
                        </span>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {canSeePrices && (
                  <div className="space-y-2">
                    <Label htmlFor="oslista-1-valor-total-r">Valor total (R$)</Label>
                    <Input id="oslista-1-valor-total-r"
                      type="number"
                      step="0.01"
                      value={form.valor_total}
                      onChange={(e) => setForm({ ...form, valor_total: e.target.value })}
                    />
                    {/* O total da OS é a soma dos itens menos o desconto (tg_os_soma_os_itens): ao incluir o primeiro
                        item, o número digitado aqui é substituído. Sem esta frase, o total "mudava sozinho". */}
                    <p className="text-xs text-muted-foreground">
                      Vale até você incluir os itens: depois o total passa a ser a soma deles, menos o desconto.
                    </p>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleCreate} disabled={gravando}>
                  {gravando ? "Criando…" : "Criar OS"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          </>
        }
      />

      {/* 2 colunas já no celular: 4 cartões empilhados empurravam a lista para ~500px abaixo. */}
      <div className="grid grid-cols-2 gap-3 md:gap-6 xl:grid-cols-4">
        <KpiCard label="OS em aberto" value={kpisOS.abertas} tone="cyan" />
        <KpiCard label="Em produção" value={kpisOS.producao} tone="magenta" />
        <KpiCard label="Entregues" value={kpisOS.entregues} tone="amber" />
        {/* O valor em R$ (text-3xl) não cabe em meia coluna de 375px e o KpiCard
            corta com overflow-hidden: este cartão ocupa a linha inteira no celular. */}
        <KpiCard
          label={canSeePrices ? "Valor em produção" : "Total de OS"}
          value={canSeePrices ? moeda(kpisOS.valorAberto) : os.length}
          tone="cyan"
          className={canSeePrices ? "col-span-2 md:col-span-1" : undefined}
        />
      </div>

      {finalidades.size > 0 && (
        <div role="group" aria-label="Que OS mostrar" className="flex gap-1 text-xs">
          {(
            [
              ["todas", "Todas"],
              ["vendas", "Vendas"],
              ["internas", `Internas (${finalidades.size})`],
            ] as const
          ).map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={mostrar === valor}
              onClick={() => setMostrar(valor)}
              className={
                mostrar === valor
                  ? "rounded-full border border-foreground/30 bg-foreground/10 px-3 py-1 font-semibold"
                  : "rounded-full border border-border px-3 py-1 text-muted-foreground hover:bg-muted"
              }
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}

      <DataPanel
        busca={buscaOS}
        onBusca={setBuscaOS}
        placeholder="Buscar OS..."
        rodape={
          <span>
            Mostrando {osFiltradas.length} de {os.length} ordens
          </span>
        }
      >
        {/* Celular: cartões com o cartão inteiro clicável (alvo ≥ 56px). */}
        <ul className="divide-y divide-border md:hidden">
          {isLoading && (
            <li className="p-4 text-center text-xs text-muted-foreground">Carregando...</li>
          )}
          {!isLoading && osFiltradas.length === 0 && (
            <li className="p-4 text-center text-xs text-muted-foreground">Nenhuma OS</li>
          )}
          {osFiltradas.map((o: any) => (
            <li key={o.id}>
              <Link
                to="/os/$id"
                params={{ id: o.id }}
                className="flex min-h-14 items-center gap-3 px-3 py-3 active:bg-foreground/5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-bold text-foreground">
                    <span className="mr-2 font-mono text-xs font-normal text-[color:var(--status-cyan)]">
                      #{o.numero}
                    </span>
                    {o.titulo}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{o.cliente_nome}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <StatusChip label={rotuloDe(o.status)} tone={toneOS(o.status)} />
                    {finalidades.get(o.id) && (
                      <Badge variant="outline">{ROTULO_DA_FINALIDADE[finalidades.get(o.id)!.finalidade]}</Badge>
                    )}
                    <span>Prazo {formatarData(o.prazo_entrega)}</span>
                  </div>
                </div>
                {canSeePrices && (
                  <span className="shrink-0 text-sm font-bold text-foreground">
                    {moeda(Number(o.valor_total))}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <Table className="hidden md:table">
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Prazo</TableHead>
              {canSeePrices && <TableHead>Valor</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={6} className="py-2">
                  <Carregando />
                </TableCell>
              </TableRow>
            )}
            {!isLoading && osFiltradas.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Nenhuma OS
                </TableCell>
              </TableRow>
            )}
            {osFiltradas.map((o: any) => (
              // A linha inteira abre a OS (a dica da tela promete isso); os Links
              // ficam para teclado/leitor de tela e param a propagação para não
              // navegar duas vezes.
              <TableRow key={o.id} className="cursor-pointer" onClick={() => abrirOS(o.id)}>
                <TableCell>
                  <Link
                    to="/os/$id"
                    params={{ id: o.id }}
                    onClick={(e) => e.stopPropagation()}
                    className="font-mono text-xs text-[color:var(--status-cyan)]"
                  >
                    #{o.numero}
                  </Link>
                </TableCell>
                <TableCell className="font-bold text-foreground">
                  <Link to="/os/$id" params={{ id: o.id }} onClick={(e) => e.stopPropagation()}>
                    {o.titulo}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {finalidades.get(o.id) ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline">{ROTULO_DA_FINALIDADE[finalidades.get(o.id)!.finalidade]}</Badge>
                      {finalidades.get(o.id)!.local && <span className="text-xs">{finalidades.get(o.id)!.local}</span>}
                    </span>
                  ) : (
                    o.cliente_nome
                  )}
                </TableCell>
                <TableCell>
                  {/* Trocar "_" por espaço mostrava "aguardando aprovacao
                      arte" — o valor do enum com um retoque, não o nome que a
                      equipe usa. O rótulo vem da mesma fonte do quadro. */}
                  <StatusChip label={rotuloDe(o.status)} tone={toneOS(o.status)} />
                </TableCell>
                <TableCell>{formatarData(o.prazo_entrega)}</TableCell>
                {canSeePrices && (
                  <TableCell className="font-bold text-foreground">
                    {moeda(Number(o.valor_total))}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <OrcamentosQueNaoViraramOs termo={buscaOS} />
      </DataPanel>
    </div>
  );
}
