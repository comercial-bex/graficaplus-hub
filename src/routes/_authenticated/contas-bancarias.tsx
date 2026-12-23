import { hojeBr, diasAntesDeHojeBr } from "@/lib/hoje-br";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Banknote,
  Landmark,
  Plus,
  Upload,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
} from "lucide-react";
import { toast } from "sonner";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { KpiCard } from "@/components/bex/KpiCard";
import { StatusChip } from "@/components/bex/StatusChip";
import { DataPanel } from "@/components/bex/DataPanel";
import { NeonButton } from "@/components/bex/NeonButton";
import { DicaIcone } from "@/components/bex/Dica";
import { dicaTela } from "@/lib/dicas";
import { mensagemErro } from "@/lib/erros";
import { chaveLinha, jaConferida, lerExtratoSemSaldos, type LinhaExtrato } from "@/lib/extrato";
import { useAuth } from "@/lib/auth-context";
import { ConciliarAMaoDialog } from "@/components/financeiro/conciliar-a-mao-dialog";
import { podeLigarAMao, type MovimentoLigado } from "@/domain/financeiro/conciliar-a-mao";

export const Route = createFileRoute("/_authenticated/contas-bancarias")({
  head: () => ({
    meta: [
      { title: "Contas bancárias — BEX PRINT OS" },
      {
        name: "description",
        content:
          "Saldo real das contas da gráfica, importação de extrato OFX/CSV com validação de duplicidade e integração com o fluxo de caixa.",
      },
      { property: "og:title", content: "Contas bancárias — BEX PRINT OS" },
      {
        property: "og:description",
        content: "Importe o extrato do banco e veja o saldo real do caixa atualizar sozinho.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContasBancariasPage,
});

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR");
const hoje = () => hojeBr();

type ContaForm = {
  nome: string;
  banco: string;
  agencia: string;
  conta: string;
  tipo: string;
  saldo_inicial: string;
  saldo_inicial_data: string;
};

const contaVazia: ContaForm = {
  nome: "",
  banco: "",
  agencia: "",
  conta: "",
  tipo: "corrente",
  saldo_inicial: "0",
  saldo_inicial_data: hoje(),
};

type SaldoConta = {
  conta_id: string;
  nome: string;
  banco: string | null;
  agencia: string | null;
  conta: string | null;
  tipo: string | null;
  ativo: boolean;
  saldo_inicial: number;
  saldo_atual: number;
  movimento: number;
  lancamentos: number;
  nao_conciliados: number;
  ultimo_lancamento: string | null;
};

type Transacao = {
  id: string;
  data: string;
  descricao: string;
  valor: number;
  tipo: string;
  documento: string | null;
  origem: string;
  conciliado: boolean;
  caixa_movimentos: MovimentoLigado | null;
};

function ContasBancariasPage() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  // As mesmas chaves que o banco cobra: cadastrar conta pede pagamentos.create
  // ou pagamentos.update; importar o extrato lança no caixa e concilia, e a
  // função importar_extrato exige pagamentos.confirm. Quem só vê o financeiro
  // enxerga saldo e extrato, sem os botões.
  const podeCadastrarConta =
    hasPermission("pagamentos.create") || hasPermission("pagamentos.update");
  // Importar extrato: a chave E ver o financeiro (a vendedora tem a chave sem ver o caixa).
  const podeImportar = hasPermission("pagamentos.confirm") && hasPermission("financeiro.read");
  const [contaOpen, setContaOpen] = useState(false);
  const [form, setForm] = useState<ContaForm>(contaVazia);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const [conciliando, setConciliando] = useState<Transacao | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [arquivoNome, setArquivoNome] = useState("");
  const [linhas, setLinhas] = useState<LinhaExtrato[]>([]);
  const [saldosIgnorados, setSaldosIgnorados] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: contas = [], isLoading } = useQuery({
    queryKey: ["saldo-contas"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("vw_saldo_conta")
        .select("*")
        .order("nome");
      if (error) throw error;
      return (data ?? []) as SaldoConta[];
    },
  });

  const contaAtiva = selecionada ?? contas[0]?.conta_id ?? null;

  // Até que dia o extrato de cada conta foi conferido linha a linha com o banco: a importação não
  // traz de novo o que vai até esse dia (migração 20261116230000).
  const { data: conferidoAte = {} } = useQuery({
    queryKey: ["contas-extrato-conferido"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contas_bancarias")
        .select("id, extrato_conferido_ate");
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((c) => [c.id, c.extrato_conferido_ate])) as Record<
        string,
        string | null
      >;
    },
  });
  const conferidaAte = contaAtiva ? (conferidoAte[contaAtiva] ?? null) : null;

  const { data: transacoes = [] } = useQuery({
    queryKey: ["banco-transacoes", contaAtiva],
    enabled: !!contaAtiva,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banco_transacoes")
        .select(
          "id, data, descricao, valor, tipo, documento, origem, conciliado, caixa_movimentos(origem, pagamento_id, conta_pagar_id, os_id)",
        )
        .eq("conta_id", contaAtiva!)
        .order("data", { ascending: false })
        .limit(300);
      if (error) throw error;
      return (data ?? []) as Transacao[];
    },
  });

  const criarConta = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("contas_bancarias").insert({
        nome: form.nome,
        banco: form.banco || null,
        agencia: form.agencia || null,
        conta: form.conta || null,
        tipo: form.tipo,
        saldo_inicial: Number(form.saldo_inicial) || 0,
        saldo_inicial_data: form.saldo_inicial_data || hoje(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Conta cadastrada");
      qc.invalidateQueries({ queryKey: ["saldo-contas"] });
      setContaOpen(false);
      setForm(contaVazia);
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  const importar = useMutation({
    mutationFn: async () => {
      if (!contaAtiva) throw new Error("Selecione a conta bancária antes de importar.");
      const { data, error } = await (supabase as any).rpc("importar_extrato", {
        p_conta_id: contaAtiva,
        p_linhas: linhas,
      });
      if (error) throw error;
      // O mesmo Pix existe no extrato e no pagamento que o sistema registrou; sem ligar os dois, o
      // fluxo de caixa conta em dobro. A conciliação liga os pares certos (valor exato, até 3 dias,
      // um para um). Se ela falhar, a importação já deu certo e continua valendo.
      let ligados = 0;
      try {
        const { data: c } = await (supabase as any).rpc("conciliar_extrato_com_pagamentos", { p_aplicar: true });
        ligados = Number((c as { ligados?: number } | null)?.ligados ?? 0) || 0;
      } catch {
        ligados = 0;
      }
      // O mesmo para as saídas: a conta a pagar paga pelo sistema e a linha dela no extrato.
      let saidasLigadas = 0;
      try {
        const { data: c } = await supabase.rpc("conciliar_extrato_com_contas_pagas", { p_aplicar: true });
        saidasLigadas = Number((c as { ligados?: number } | null)?.ligados ?? 0) || 0;
      } catch {
        saidasLigadas = 0;
      }
      return {
        ...(data as {
          importadas: number;
          duplicadas: number;
          saldos_ignorados?: number;
          ja_conferidas?: number;
          conferido_ate?: string | null;
          saldo_atual: number;
        }),
        ligados,
        saidasLigadas,
      };
    },
    onSuccess: (r) => {
      const conferidas = Number(r.ja_conferidas ?? 0);
      const saldos = Number(r.saldos_ignorados ?? 0);
      toast.success(
        `${r.importadas} lançamento(s) importado(s)` +
          (r.duplicadas > 0 ? ` · ${r.duplicadas} já existiam e foram ignorados` : "") +
          (conferidas > 0
            ? ` · ${conferidas} até ${r.conferido_ate ? dataBR(r.conferido_ate) : "o dia conferido"} já conferido(s) com o banco`
            : "") +
          (saldos > 0 ? ` · ${saldos} linha(s) de saldo do banco ficaram de fora` : "") +
          (r.ligados > 0 ? ` · ${r.ligados} Pix ligado(s) aos pagamentos do sistema` : "") +
          (r.saidasLigadas > 0 ? ` · ${r.saidasLigadas} saída(s) ligada(s) a contas já pagas` : ""),
      );
      qc.invalidateQueries({ queryKey: ["saldo-contas"] });
      qc.invalidateQueries({ queryKey: ["banco-transacoes"] });
      qc.invalidateQueries({ queryKey: ["vw-fluxo-caixa"] });
      qc.invalidateQueries({ queryKey: ["caixa-movimentos"] });
      setImportOpen(false);
      setLinhas([]);
      setSaldosIgnorados(0);
      setArquivoNome("");
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  async function escolherArquivo(file: File | undefined) {
    if (!file) return;
    const texto = await file.text();
    const { linhas: lidas, saldosIgnorados: saldos } = lerExtratoSemSaldos(file.name, texto);
    if (lidas.length === 0) {
      toast.error(
        saldos > 0
          ? "Esse arquivo só tem linhas de saldo do banco: nenhum lançamento para importar."
          : "Não encontramos lançamentos nesse arquivo. Use OFX do banco ou CSV com data, descrição e valor.",
      );
      return;
    }
    setArquivoNome(file.name);
    setLinhas(lidas);
    setSaldosIgnorados(saldos);
  }

  const repetidasNoArquivo = useMemo(() => {
    const vistos = new Set<string>();
    const dup = new Set<number>();
    linhas.forEach((l, i) => {
      const k = chaveLinha(l);
      if (vistos.has(k)) dup.add(i);
      vistos.add(k);
    });
    return dup;
  }, [linhas]);

  const kpis = useMemo(() => {
    const saldo = contas.reduce((a, c) => a + Number(c.saldo_atual ?? 0), 0);
    const naoConc = contas.reduce((a, c) => a + Number(c.nao_conciliados ?? 0), 0);
    const limite = diasAntesDeHojeBr(30);
    const recentes = transacoes.filter((t) => t.data >= limite);
    const entradas = recentes
      .filter((t) => t.tipo === "credito")
      .reduce((a, t) => a + Number(t.valor), 0);
    const saidas = recentes
      .filter((t) => t.tipo !== "credito")
      .reduce((a, t) => a + Number(t.valor), 0);
    return { saldo, naoConc, entradas, saidas };
  }, [contas, transacoes]);

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return transacoes;
    return transacoes.filter(
      (t) => t.descricao.toLowerCase().includes(q) || (t.documento ?? "").toLowerCase().includes(q),
    );
  }, [transacoes, busca]);

  // O que de fato entra: o período já conferido com o banco fica de fora.
  const novasNoArquivo = linhas.filter((l) => !jaConferida(l, conferidaAte));
  const conferidasNoArquivo = linhas.length - novasNoArquivo.length;
  const previaValor = novasNoArquivo.reduce(
    (a, l) => a + (l.tipo === "credito" ? l.valor : -l.valor),
    0,
  );

  return (
    <div>
      <SectionHeader
        ajuda={dicaTela("/contas-bancarias")}
        breadcrumb="Financeiro"
        title="Contas bancárias"
        description="Saldo real de cada conta. Importe o extrato do banco (OFX ou CSV) e cada lançamento novo entra no caixa automaticamente — os repetidos são ignorados."
        actions={
          (podeCadastrarConta || podeImportar) && (
            <>
              {podeCadastrarConta && (
                <Button variant="outline" onClick={() => setContaOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nova conta
                </Button>
              )}
              {podeImportar && (
                <NeonButton onClick={() => setImportOpen(true)} disabled={!contaAtiva}>
                  <Upload className="h-4 w-4" />
                  Importar extrato
                </NeonButton>
              )}
            </>
          )
        }
      />

      {!podeCadastrarConta && !podeImportar && (
        <p className="mb-4 text-sm text-muted-foreground">Lançar e dar baixa é com o financeiro.</p>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Saldo real das contas"
          value={brl(kpis.saldo)}
          icon={Wallet}
          tone={kpis.saldo >= 0 ? "cyan" : "magenta"}
        />
        <KpiCard
          label="Entradas (30 dias)"
          value={brl(kpis.entradas)}
          icon={ArrowUpCircle}
          tone="lime"
          hint="Conta selecionada"
        />
        <KpiCard
          label="Saídas (30 dias)"
          value={brl(kpis.saidas)}
          icon={ArrowDownCircle}
          tone="magenta"
          hint="Conta selecionada"
        />
        <KpiCard
          label="A conciliar"
          value={kpis.naoConc}
          icon={Banknote}
          tone={kpis.naoConc > 0 ? "amber" : "muted"}
          hint="Lançamentos sem par no caixa"
        />
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {isLoading && <div className="text-sm text-muted-foreground">Carregando contas...</div>}
        {!isLoading && contas.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground md:col-span-2 xl:col-span-3">
            Nenhuma conta cadastrada. Comece cadastrando a conta usada pela gráfica e informe o
            saldo do dia — a partir daí o extrato mantém o saldo em dia.
          </div>
        )}
        {contas.map((c) => {
          const ativa = c.conta_id === contaAtiva;
          return (
            <button
              key={c.conta_id}
              type="button"
              onClick={() => setSelecionada(c.conta_id)}
              className={`rounded-xl border p-5 text-left transition ${
                ativa
                  ? "border-[color:var(--bex-cyan)] bg-card shadow-lg"
                  : "border-border bg-card/60 hover:border-muted-foreground/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-4 w-4 shrink-0 text-[color:var(--bex-cyan)]" />
                    <span className="line-clamp-2 min-w-0 break-words font-semibold">{c.nome}</span>
                  </div>
                  <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
                    {[c.banco, c.agencia && `Ag. ${c.agencia}`, c.conta && `C/C ${c.conta}`]
                      .filter(Boolean)
                      .join(" · ") || "sem dados bancários"}
                  </div>
                </div>
                <StatusChip
                  className="shrink-0"
                  label={c.nao_conciliados > 0 ? `${c.nao_conciliados} a conciliar` : "Conciliada"}
                  tone={c.nao_conciliados > 0 ? "amber" : "lime"}
                />
              </div>
              <div className="mt-4 text-2xl font-bold tabular-nums">
                {brl(Number(c.saldo_atual ?? 0))}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {c.lancamentos} lançamento(s)
                {c.ultimo_lancamento ? ` · último em ${dataBR(c.ultimo_lancamento)}` : ""}
              </div>
              {conferidoAte[c.conta_id] && (
                <div className="mt-1 text-xs text-muted-foreground">
                  Conferido com o extrato do banco até {dataBR(conferidoAte[c.conta_id]!)}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <DataPanel
        busca={busca}
        onBusca={setBusca}
        placeholder="Buscar lançamento..."
        rodape={<span>{filtradas.length} lançamento(s) no extrato desta conta</span>}
      >
        {filtradas.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Nenhum lançamento importado nesta conta ainda.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Situação</TableHead>
                {podeImportar && <TableHead />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">{dataBR(t.data)}</TableCell>
                  <TableCell className="max-w-[380px]">
                    <span className="line-clamp-2 break-words">{t.descricao}</span>
                    {t.documento && (
                      <span className="block truncate text-xs text-muted-foreground">Doc. {t.documento}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs uppercase text-muted-foreground">
                    {t.origem}
                  </TableCell>
                  <TableCell
                    className={`whitespace-nowrap text-right font-bold tabular-nums ${
                      t.tipo === "credito"
                        ? "text-[color:var(--bex-amber)]"
                        : "text-[color:var(--bex-magenta)]"
                    }`}
                  >
                    {t.tipo === "credito" ? "+" : "−"} {brl(Number(t.valor))}
                  </TableCell>
                  <TableCell>
                    <StatusChip
                      label={t.conciliado ? "No caixa" : "Pendente"}
                      tone={t.conciliado ? "lime" : "amber"}
                    />
                  </TableCell>
                  {podeImportar && (
                    <TableCell className="text-right">
                      {podeLigarAMao(t.caixa_movimentos) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Conciliar ${t.descricao}`}
                          onClick={() => setConciliando(t)}
                        >
                          Conciliar
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataPanel>

      {conciliando && contaAtiva && (
        <ConciliarAMaoDialog linha={conciliando} contaId={contaAtiva} onFechar={() => setConciliando(null)} />
      )}

      {/* Nova conta */}
      <Dialog open={contaOpen} onOpenChange={setContaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova conta bancária</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="conta-7-nome-da-conta" className="flex items-center gap-1.5">
                Nome da conta *
                <DicaIcone
                  texto="Como você chama essa conta no dia a dia, ex.: Itaú Movimento."
                  rotulo="Nome da conta"
                />
              </Label>
              <Input id="conta-7-nome-da-conta"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Itaú movimento"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conta-6-banco">Banco</Label>
              <Input id="conta-6-banco"
                value={form.banco}
                onChange={(e) => setForm({ ...form, banco: e.target.value })}
                placeholder="Itaú"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conta-5-tipo">Tipo</Label>
              <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                <SelectTrigger id="conta-5-tipo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="corrente">Conta corrente</SelectItem>
                  <SelectItem value="poupanca">Poupança</SelectItem>
                  <SelectItem value="pagamento">Conta de pagamento</SelectItem>
                  <SelectItem value="caixa">Caixa interno</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="conta-4-agencia">Agência</Label>
              <Input id="conta-4-agencia"
                value={form.agencia}
                onChange={(e) => setForm({ ...form, agencia: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conta-3-conta">Conta</Label>
              <Input id="conta-3-conta"
                value={form.conta}
                onChange={(e) => setForm({ ...form, conta: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conta-2-saldo-de-partida-r" className="flex items-center gap-1.5">
                Saldo de partida (R$)
                <DicaIcone
                  texto="Saldo que a conta tinha na data abaixo. O extrato importado soma a partir daqui."
                  rotulo="Saldo de partida"
                />
              </Label>
              <Input id="conta-2-saldo-de-partida-r"
                type="number"
                step="0.01"
                value={form.saldo_inicial}
                onChange={(e) => setForm({ ...form, saldo_inicial: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conta-1-data-do-saldo">Data do saldo</Label>
              <Input id="conta-1-data-do-saldo"
                type="date"
                value={form.saldo_inicial_data}
                onChange={(e) => setForm({ ...form, saldo_inicial_data: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => criarConta.mutate()}
              disabled={!form.nome || criarConta.isPending}
            >
              Salvar conta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Importar extrato */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Importar extrato bancário</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border border-dashed border-border p-6 text-center">
              <input
                ref={inputRef}
                type="file"
                accept=".ofx,.csv,.txt"
                className="hidden"
                onChange={(e) => void escolherArquivo(e.target.files?.[0])}
              />
              <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">
                Envie o arquivo OFX do banco ou uma planilha CSV com data, descrição e valor.
              </p>
              <Button variant="outline" className="mt-3" onClick={() => inputRef.current?.click()}>
                Escolher arquivo
              </Button>
              {arquivoNome && (
                <p className="mt-3 text-xs text-muted-foreground">
                  {arquivoNome} · {linhas.length} lançamento(s) lido(s)
                  {saldosIgnorados > 0 &&
                    ` · ${saldosIgnorados} linha(s) de saldo do banco fora (não é dinheiro entrando)`}
                  {conferidasNoArquivo > 0 &&
                    ` · ${conferidasNoArquivo} até ${dataBR(conferidaAte!)} já conferido(s), não entram`}{" "}
                  · resultado do que entra{" "}
                  <strong className="text-foreground">{brl(previaValor)}</strong>
                </p>
              )}
            </div>

            {linhas.length > 0 && (
              <div className="max-h-72 overflow-y-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {linhas.map((l, i) => (
                      <TableRow
                        key={`${chaveLinha(l)}-${i}`}
                        className={
                          repetidasNoArquivo.has(i) || jaConferida(l, conferidaAte)
                            ? "opacity-50"
                            : ""
                        }
                      >
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {dataBR(l.data)}
                        </TableCell>
                        <TableCell className="max-w-[420px] truncate">
                          {l.descricao}
                          {repetidasNoArquivo.has(i) && (
                            <span className="ml-2 text-xs uppercase text-[color:var(--bex-amber)]">
                              repetido no arquivo
                            </span>
                          )}
                          {jaConferida(l, conferidaAte) && (
                            <span className="ml-2 text-xs uppercase text-muted-foreground">
                              já conferido
                            </span>
                          )}
                        </TableCell>
                        <TableCell
                          className={`text-right tabular-nums ${
                            l.tipo === "credito"
                              ? "text-[color:var(--bex-amber)]"
                              : "text-[color:var(--bex-magenta)]"
                          }`}
                        >
                          {l.tipo === "credito" ? "+" : "−"} {brl(l.valor)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Linha de saldo do banco ("SALDO TOTAL DISPONÍVEL DIA", "SALDO ANTERIOR") não entra: é
              o banco dizendo quanto há, não dinheiro entrando. Lançamento que já existe nesta conta
              também não entra
              {conferidaAte
                ? `, nem nada até ${dataBR(conferidaAte)}, quando o extrato foi conferido com o banco.`
                : "."}
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => importar.mutate()}
              disabled={novasNoArquivo.length === 0 || importar.isPending}
            >
              {importar.isPending
                ? "Importando..."
                : linhas.length > 0 && novasNoArquivo.length === 0
                  ? "Nada novo para importar"
                  : `Importar ${novasNoArquivo.length} lançamento(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
