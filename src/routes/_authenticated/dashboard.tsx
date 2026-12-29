/* eslint-disable @typescript-eslint/no-explicit-any */
import { hojeBr } from "@/lib/hoje-br";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { mensagemErro } from "@/lib/erros";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/lib/module-data";
import { fromFinancialView, type NivelDeVisao } from "@/lib/supabase-financial-views";
import {
  BellRing,
  Users,
  FileText,
  ClipboardList,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Wallet,
  Receipt,
  Factory,
  Package,
  MessageCircle,
  Palette,
  SquareKanban,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { getRoutePermissions, type Permission } from "@/lib/permissions";
import { podeAbrirRota } from "@/lib/menu";
import { CalendarClock } from "lucide-react";
import {
  fraseDaValidade,
  resumoDaValidade,
  type OrcamentoParaValidade,
} from "@/domain/orcamentos/validade-no-painel";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { PendenciasDoMeuPapel } from "@/components/painel/PendenciasDoMeuPapel";
import { ResumoDoDia } from "@/components/painel/ResumoDoDia";
import { MinhasComissoes } from "@/components/painel/MinhasComissoes";
import { MinhaMeta } from "@/components/metas/minha-meta";
import { PainelProducao } from "@/components/painel/PainelProducao";
import { MetaDoMes } from "@/components/painel/MetaDoMes";
import { FaturamentoDoMes } from "@/components/painel/FaturamentoDoMes";
import { ContasDoMes, SaldoDoMes } from "@/components/painel/ContasDoMes";
import { Linha, Ranking } from "@/components/painel/pecas-do-painel";
import { JanelasDeVencimento } from "@/components/painel/JanelasDeVencimento";
import { MetasDaEquipe } from "@/components/painel/MetasDaEquipe";
import { PrecoDoCatalogo } from "@/components/painel/PrecoDoCatalogo";
import { dicaTela } from "@/lib/dicas";
import { KpiCard } from "@/components/bex/KpiCard";
import { StatusChip } from "@/components/bex/StatusChip";
import { coberturaDoCusto, lucroComparavel, osEmAndamento } from "@/domain/os/resultado";
import { nomeDaConversa, resumoDaConversa } from "@/domain/whatsapp/caixa-de-entrada";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Carregando } from "@/components/bex/Carregando";
import { percentual } from "@/lib/percentual";
import {
  contasDoMes,
  diasDoMes,
  diasPorEtapa,
  entradasESaidas,
  horasPorMaquina,
  osPorEtapa,
  saidasDasContas,
  type ApontamentoFechado,
  type ContaDoMes,
  type LinhaDoFluxo,
  type MudancaDeStatus,
} from "@/domain/painel/graficos";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — BEX PRINT OS" }] }),
  component: DashboardPage,
});

// Tabelas com SELECT revogado na base — contar pela view operacional.
const COUNT_VIEW: Record<string, string> = {
  ordens_servico: "ordens_servico_operacional",
  orcamentos: "orcamentos_operacional",
  itens_os: "itens_os_operacional",
};

function useCount(table: any, filter?: (q: any) => any) {
  return useQuery<number>({
    queryKey: ["count", table, filter?.toString() ?? ""],
    queryFn: async () => {
      const alvo = COUNT_VIEW[table as string] ?? table;
      let q: any = (supabase as any).from(alvo).select("id", { count: "exact", head: true });
      if (filter) q = filter(q);
      const { count, error } = await q;
      // Sem isto uma consulta recusada vira "0" no painel, que parece um número de verdade.
      if (error) throw error;
      return count ?? 0;
    },
  });
}

const brlInteiro = (n: number | string | null | undefined) =>
  `R$ ${Number(n ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;

/** Eixo em milhares: "15 mil" cabe onde "R$ 15.000" não cabe. */
const mil = (n: number) => (Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(n));

// Letra em --popover-foreground: o texto do balão nunca usa a cor da série.
const chartTooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    color: "var(--popover-foreground)",
    border: "1px solid var(--border)",
    borderRadius: "0.75rem",
    fontSize: "14px",
  },
  itemStyle: { color: "var(--popover-foreground)" },
  labelStyle: { color: "var(--popover-foreground)", fontWeight: 700 },
  cursor: { fill: "var(--muted-foreground)", fillOpacity: 0.08 },
};
const eixo = { tick: { fontSize: 13, fill: "var(--muted-foreground)" }, tickLine: false, axisLine: false } as const;
const grade = <CartesianGrid vertical={false} stroke="var(--border)" />;
const legenda = (
  <Legend
    verticalAlign="top"
    align="left"
    height={32}
    iconType="square"
    wrapperStyle={{ fontSize: "14px" }}
    formatter={(v) => <span style={{ color: "var(--foreground)" }}>{v}</span>}
  />
);

function BexCard({ title, nota, children }: { title: string; nota?: string; children: React.ReactNode }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold leading-snug">{title}</CardTitle>
        {nota && <p className="text-sm text-muted-foreground">{nota}</p>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** Um assunto por vidro: vários números juntos, com o título em cima. */
function GrupoDeIndicadores({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section aria-label={titulo} className="grupo-de-indicadores vidro border p-5 md:p-6">
      <h2 className="mb-4 text-base font-bold text-foreground">{titulo}</h2>
      {children}
    </section>
  );
}

/** Barras deitadas com o valor escrito na ponta: compara tamanho sem precisar de legenda. */
function BarrasComValor({
  dados,
  formatar,
  vazio,
}: {
  dados: { nome: string; valor: number }[];
  formatar: (n: number) => string;
  vazio: string;
}) {
  const maior = Math.max(...dados.map((d) => d.valor), 0);
  if (maior <= 0) return <p className="text-sm text-muted-foreground">{vazio}</p>;
  return (
    <ul className="grid grid-cols-[fit-content(45%)_minmax(0,1fr)_auto] gap-x-3 gap-y-1">
      {dados.map((d) => (
        <li key={d.nome} className="col-span-3 grid min-h-9 grid-cols-subgrid items-center text-sm">
          <span className="break-words leading-tight text-foreground">{d.nome}</span>
          <span aria-hidden="true">
            <span className="block h-3.5 rounded-r bg-[color:var(--chart-1)]" style={{ width: `${(100 * d.valor) / maior}%` }} />
          </span>
          <span className="whitespace-nowrap text-right font-bold tabular-nums text-foreground">{formatar(d.valor)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Lê uma tabela inteira em páginas: o PostgREST corta em 1.000 linhas sem avisar. */
async function lerTudo<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const tudo: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await pagina(de, de + 999);
    if (error) throw error;
    const linhas = (data ?? []) as T[];
    tudo.push(...linhas);
    if (linhas.length < 1000) return tudo;
  }
}

/**
 * O painel muda conforme quem entra.
 *
 * Até 20/09/2026 era um só para os dez papéis, e o impressor abria o sistema
 * num painel de faturamento e margem — telemetria da gráfica inteira, nada da
 * rotina dele. O organograma real tem funções muito diferentes entre si:
 * recepção, oficina, gerência, financeiro. Quem imprime precisa de fila com
 * prazo; quem gerencia precisa de telemetria.
 *
 * Por enquanto só a produção tem painel próprio — é a rotina mais distante do
 * painel atual. Atendimento, financeiro e cliente entram nos próximos passos;
 * até lá seguem no painel completo, que agora abre com o bloco "O que falta de
 * mim" filtrado pelo papel de cada um.
 */
function DashboardPage() {
  const { canSeeFinancials, canSeePrices, nivelDeVisao, hasRole, hasAnyRole, hasPermission } =
    useAuth();

  // Quem só imprime vai para a oficina. Acumular função é comum na gráfica, e
  // gerente/admin continuam no painel completo mesmo sendo também operador.
  if (hasRole("operador") && !hasAnyRole(["admin", "gestor", "financeiro"])) {
    return <PainelProducao />;
  }

  return (
    <PainelCompleto
      canSeeFinancials={canSeeFinancials}
      canSeePrices={canSeePrices}
      nivelDeVisao={nivelDeVisao}
      hasPermission={hasPermission}
    />
  );
}

/**
 * Atalhos de ação do celular: no balcão o painel abre e a pessoa precisa
 * chegar em OS, orçamento ou quadro com um toque, não rolar oito KPIs. A
 * mesma regra do guarda de rota (qualquer permissão da lista basta) decide
 * quem vê cada tile — assim o atalho nunca leva a "Acesso restrito".
 */
const ATALHOS_CELULAR: { to: "/os" | "/orcamentos" | "/kanban" | "/whatsapp"; rotulo: string; icon: LucideIcon }[] = [
  { to: "/os", rotulo: "Ordens de serviço", icon: ClipboardList },
  { to: "/orcamentos", rotulo: "Orçamentos", icon: FileText },
  { to: "/kanban", rotulo: "Quadro de produção", icon: SquareKanban },
  { to: "/whatsapp", rotulo: "WhatsApp", icon: MessageCircle },
];

function PainelCompleto({
  canSeeFinancials,
  canSeePrices,
  nivelDeVisao,
  hasPermission,
}: {
  canSeeFinancials: boolean;
  canSeePrices: boolean;
  nivelDeVisao: NivelDeVisao;
  hasPermission: (permission: Permission) => boolean;
}) {
  const atalhos = ATALHOS_CELULAR.filter((a) =>
    (getRoutePermissions(a.to) ?? []).some(hasPermission),
  );
  const clientes = useCount("clientes");
  const orcamentos = useCount("orcamentos", (q) => q.in("status", ["rascunho", "enviado"]));
  const maquinasAtivas = useCount("maquinas", (q) => q.eq("ativa", true));
  const artesAguardando = useCount("ordens_servico", (q) =>
    q.eq("status", "aguardando_aprovacao_arte"),
  );
  const osAbertas = useCount("ordens_servico", (q) =>
    q.not("status", "in", "(concluido,faturado,cancelado)"),
  );
  const today = hojeBr();
  const osAtrasadas = useCount("ordens_servico", (q) =>
    q.lt("prazo_entrega", today).not("status", "in", "(concluido,faturado,cancelado)"),
  );

  /**
   * Avisos ao cliente parados na fila.
   *
   * Fica no Dashboard porque a tela de Avisos não resolve nada se ninguém
   * entrar nela: a fila enchia desde agosto e NENHUMA tela do sistema a lia.
   * Só conta os que têm cliente vinculado: os sem vínculo não têm a quem ser
   * entregues e esconderiam os de verdade.
   */
  const avisosParados = useQuery({
    queryKey: ["dash-avisos-parados"],
    queryFn: async () => {
      const { count } = await (supabase as any)
        .from("vw_avisos_pendentes")
        .select("id", { count: "exact", head: true })
        .not("cliente_id", "is", null);
      return count ?? 0;
    },
  });

  // Orçamentos enviados para vencer (02/11/2026). O quadro mostra "vence em N
  // dias" em cada cartão, mas o dia começa pelo painel. Só os enviados contam;
  // a validade é enviado_em + validade_dias, a mesma conta do quadro.
  const orcamentosVencendo = useQuery({
    queryKey: ["dash-orcamentos-vencendo"],
    refetchInterval: 120_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("orcamentos")
        .select("id, status, enviado_em, validade_dias")
        .eq("status", "enviado");
      if (error) throw error;
      return resumoDaValidade((data ?? []) as OrcamentoParaValidade[], new Date());
    },
  });
  const fraseDeValidade = orcamentosVencendo.data ? fraseDaValidade(orcamentosVencendo.data) : null;

  // Dinheiro que ENTROU (24/10/2026). O "Faturamento" abaixo é o valor das OS
  // vendidas; dar baixa numa parcela não mexia em nada do painel. Reage às
  // baixas (invalidarPainelDoCaixa) e se relê sozinho a cada minuto.
  const caixa = useQuery({
    queryKey: ["dash-caixa"],
    enabled: canSeeFinancials,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("dashboard_caixa");
      if (error) throw error;
      return data as {
        recebido_hoje: number;
        recebido_7_dias: number;
        recebido_mes: number;
        recebido_mes_anterior: number;
        recebimentos_mes: number;
        ultimo_recebimento_em: string | null;
        em_aberto: number;
        parcelas_em_aberto: number;
        atrasado: number;
        parcelas_sem_vencimento: number;
      };
    },
  });

  // Perdas de material registradas (24/10/2026): o painel só olhava ocorrências
  // com retrabalho, e a perda que existe no sistema (os_perdas) não aparecia.
  const perdas = useQuery({
    queryKey: ["dash-perdas", canSeeFinancials],
    refetchInterval: 120_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from(canSeeFinancials ? "os_perdas_financeiro" : "os_perdas")
        .select(canSeeFinancials ? "id, custo_total" : "id");
      if (error) throw error;
      const linhas = (data ?? []) as { id: string; custo_total?: number | null }[];
      return { n: linhas.length, custo: linhas.reduce((t, l) => t + Number(l.custo_total ?? 0), 0) };
    },
  });

  const { data: dashViews } = useQuery({
    queryKey: ["vw-dashboards", canSeeFinancials],
    refetchInterval: 120_000,
    queryFn: async () => {
      const client = supabase as any;
      const [comercial, financeiro, prazos, qualidade, impressao3d] = await Promise.all([
        client.from("vw_dashboard_comercial").select("*").maybeSingle(),
        // Faturamento/lucro/custo da gráfica inteira: só quem vê financeiro.
        // Sem permissão nem pede — número que a tela não mostra não precisa
        // chegar ao navegador.
        canSeeFinancials
          ? client.from("vw_dashboard_financeiro").select("*").maybeSingle()
          : Promise.resolve({ data: null }),
        client.from("vw_dashboard_prazos").select("*").maybeSingle(),
        client.from("vw_dashboard_qualidade").select("*"),
        client.from("vw_dashboard_impressao_3d").select("*").maybeSingle(),
      ]);
      return {
        comercial: comercial.data ?? null,
        financeiro: financeiro.data ?? null,
        prazos: prazos.data ?? null,
        qualidade: qualidade.data ?? [],
        impressao3d: impressao3d.data ?? null,
      };
    },
  });


  const { data: dashboardData } = useQuery({
    // Três níveis (operacional/comercial/financeiro) — a chave precisa separar
    // os três, senão o cache do vendedor serviria a lista sem preço.
    queryKey: ["dashboard-operacional", nivelDeVisao],
    queryFn: async () => {
      // ordens_servico/itens_os têm SELECT revogado na base — ler pelas views;
      // custo (custo_previsto/custo_real) só existe na view financeira; preço
      // (valor_total) existe na financeira e na comercial. Nunca pedir uma
      // coluna que a view escolhida não tem: o PostgREST derruba a consulta
      // inteira em silêncio. Até 22/09 o vendedor caía na view operacional
      // (boolean canSeeFinancials) e o faturamento dele saía R$ 0 em 12 meses.
      const colunasOs =
        nivelDeVisao === "financeiro"
          ? "id, status, valor_total, custo_previsto, custo_real, created_at"
          : nivelDeVisao === "comercial"
            ? "id, status, valor_total, created_at"
            : "id, status, created_at";
      const [os, custos, produtos, maquinas, ocorrencias, conversas, materiais, itensOs, resultados] =
        await Promise.all([
          fromFinancialView("ordens_servico", nivelDeVisao).select(colunasOs),
          // Custo por categoria é custo puro: só quem vê financeiro pede.
          canSeeFinancials
            ? supabase.from("vw_dashboard_custos_categoria").select("categoria, total")
            : Promise.resolve({ data: [] as { categoria: string | null; total: number | null }[] }),
          supabase.from("produtos").select("nome"),
          supabase.from("maquinas").select("id, nome"),
          db.from("ocorrencias").select("setor, retrabalho"),
          // Mesmo nome da caixa de entrada (cliente → nome no WhatsApp → lead →
          // telefone) e da mais recente para a mais antiga. Antes o nome era só
          // o do WhatsApp — conversa sem ele saía em branco — e "recentes" era a
          // ordem em que o banco devolvia as linhas.
          db
            .from("whatsapp_conversas")
            .select(
              "id, telefone, nome_contato, ultima_mensagem, nao_lidas, ultima_mensagem_at, " +
                "cliente:clientes!whatsapp_conversas_cliente_id_fkey(id, nome), " +
                "lead:leads!whatsapp_conversas_lead_id_fkey(id, nome, status)",
            )
            .order("ultima_mensagem_at", { ascending: false, nullsFirst: false }),
          supabase.from("materiais").select("id, nome, unidade, estoque, estoque_minimo"),
          // valor_total do item é preço de venda (ordena "Produtos · mais
          // vendidos"): o vendedor vê pela view comercial, que tem valor_total
          // mas não custo_unitario. Operacional segue sem coluna de dinheiro.
          fromFinancialView("itens_os", nivelDeVisao).select(
            canSeePrices ? "descricao, quantidade, valor_total" : "descricao, quantidade",
          ),
          // Custo lançado por OS: é o que separa lucro real de lucro inventado.
          // `custo_real` da OS não serve — vale 0 em toda OS aberta.
          canSeeFinancials
            ? (supabase as any)
                .from("vw_resultado_os")
                .select("os_id, custo_lancado, custo_previsto, custo_realizado, lucro_previsto, lucro_realizado")
            : Promise.resolve({ data: [] }),
        ]);
      return {
        os: os.data ?? [],
        custos: custos.data ?? [],
        produtos: produtos.data ?? [],
        maquinas: maquinas.data ?? [],
        ocorrencias: ocorrencias.data ?? [],
        conversas: conversas.data ?? [],
        materiais: materiais.data ?? [],
        itensOs: itensOs.data ?? [],
        resultados: (resultados.data ?? []) as any[],
      };
    },
  });

  // Passagem das OS pelas etapas e horas de máquina: saem do histórico e do
  // apontamento de verdade. Consultas à parte para uma falha não derrubar o painel.
  const tempoDasEtapas = useQuery({
    queryKey: ["dash-tempo-por-etapa"],
    staleTime: 300_000,
    queryFn: async () => {
      const desde = new Date(Date.now() - 90 * 86_400_000).toISOString();
      return diasPorEtapa(
        await lerTudo<MudancaDeStatus>((de, ate) =>
          supabase
            .from("os_status_historico")
            .select("os_id, status_novo, mudou_em")
            .gte("mudou_em", desde)
            .order("mudou_em")
            .order("id")
            .range(de, ate),
        ),
      );
    },
  });
  const usoDasMaquinas = useQuery({
    queryKey: ["dash-horas-por-maquina"],
    staleTime: 300_000,
    queryFn: async () => {
      const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
      return lerTudo<ApontamentoFechado>((de, ate) =>
        supabase
          .from("apontamentos_producao")
          .select("maquina_id, iniciado_em, finalizado_em")
          .gte("iniciado_em", desde)
          .not("finalizado_em", "is", null)
          .order("iniciado_em")
          .order("id")
          .range(de, ate),
      );
    },
  });
  const horasDasMaquinas = horasPorMaquina(
    usoDasMaquinas.data ?? [],
    (dashboardData?.maquinas ?? []) as { id: string; nome: string }[],
  );
  const fluxo = useQuery({
    queryKey: ["dash-entradas-e-saidas"],
    enabled: canSeeFinancials,
    refetchInterval: 120_000,
    queryFn: async () => {
      const [ano, mes] = today.split("-").map(Number);
      const meses = Array.from({ length: 6 }, (_, i) => {
        const d = new Date(ano, mes - 6 + i, 1);
        return {
          chave: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
          rotulo: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
        };
      });
      const inicio = `${meses[0].chave}-01`;
      // A view põe a conta paga no dia do VENCIMENTO. Aqui é caixa: a conta entra no dia em que
      // foi paga, por isso as contas vêm da tabela e a view traz só o resto.
      const [movimentos, contasPagas] = await Promise.all([
        lerTudo<LinhaDoFluxo>((de, ate) =>
          supabase
            .from("vw_fluxo_caixa")
            .select("data, tipo, valor, realizado")
            .eq("realizado", true)
            .neq("origem", "conta_pagar")
            .gte("data", inicio)
            .lte("data", today)
            .order("data")
            .order("origem")
            .order("valor")
            .order("os_id")
            .range(de, ate),
        ),
        lerTudo<ContaDoMes>((de, ate) =>
          supabase
            .from("contas_pagar")
            .select("valor, vencimento, status, data_pagamento")
            .eq("status", "paga")
            .or(`data_pagamento.gte.${inicio},and(data_pagamento.is.null,vencimento.gte.${inicio})`)
            .order("id")
            .range(de, ate),
        ),
      ]);
      return entradasESaidas([...movimentos, ...saidasDasContas(contasPagas)], meses);
    },
  });

  // Todas as contas a pagar do mês, pagas ou não, cada uma no dia em que vence.
  const contas = useQuery({
    queryKey: ["dash-contas-do-mes", today],
    enabled: canSeeFinancials,
    refetchInterval: 120_000,
    queryFn: async () => {
      const dias = diasDoMes(today.slice(0, 7));
      return contasDoMes(
        await lerTudo<ContaDoMes>((de, ate) =>
          supabase
            .from("contas_pagar")
            .select("valor, vencimento, status, data_pagamento")
            .neq("status", "cancelada")
            .gte("vencimento", dias[0])
            .lte("vencimento", dias.at(-1)!)
            .order("id")
            .range(de, ate),
        ),
        today,
      );
    },
  });
  const caixaDoMes = fluxo.data?.at(-1);

  const os = dashboardData?.os ?? [];
  const custos = dashboardData?.custos ?? [];
  const conversas = dashboardData?.conversas ?? [];
  const materiais = dashboardData?.materiais ?? [];
  // Janela móvel dos últimos 12 meses. Antes o eixo era fixo em 2026 e o filtro
  // comparava só getMonth(), então OS de anos diferentes caíam no mesmo ponto e
  // o faturamento vinha somado entre anos.
  const hoje = new Date();
  const janelaMeses = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - 11 + i, 1);
    return {
      ano: d.getFullYear(),
      mesIndice: d.getMonth(),
      rotulo: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
    };
  });
  const osDoMes = (ano: number, mesIndice: number) =>
    os.filter((o: any) => {
      const d = new Date(o.created_at);
      // Cancelada não é venda: contava no faturamento do mês em que foi criada.
      return o.status !== "cancelado" && d.getFullYear() === ano && d.getMonth() === mesIndice;
    });
  const faturamentoMensal = janelaMeses.map(({ ano, mesIndice, rotulo }) => ({
    mes: rotulo,
    faturamento: osDoMes(ano, mesIndice).reduce((s: number, o: any) => s + Number(o.valor_total ?? 0), 0),
  }));
  // Previsto × real sobre as MESMAS OS — as que têm custo lançado. O real
  // antes era `receita − custo_real`, e custo_real vale 0 em toda OS aberta:
  // setembro saía com lucro real de 100%, o dobro do previsto. Ver
  // lucroComparavel em domain/os/resultado.
  const resultadoPorOs = new Map(
    (dashboardData?.resultados ?? []).map((r: any) => [r.os_id, r]),
  );
  const lucroPrevistoRealMensal = janelaMeses.slice(-6).map(({ ano, mesIndice, rotulo }) => {
    // OS em andamento com só parte do custo lançado fica fora da comparação
    // (custoParcial): o lucro "real" dela ainda não pagou o custo que falta.
    const linhas = osDoMes(ano, mesIndice)
      .map((o: any) => {
        const r = resultadoPorOs.get(o.id);
        return r ? { ...r, os_em_andamento: osEmAndamento(o.status) } : null;
      })
      .filter(Boolean) as any[];
    const { previsto, real, osComparadas } = lucroComparavel(linhas);
    return { mes: rotulo, previsto, real, osComparadas };
  });
  const haComparacao = lucroPrevistoRealMensal.some((m) => m.osComparadas > 0);
  const etapas = osPorEtapa(os as unknown as { status: string | null }[]);
  const custoPorCategoria = Object.entries(
    custos.reduce(
      (acc: Record<string, number>, c: any) => ({
        ...acc,
        [c.categoria || "Outros"]: (acc[c.categoria || "Outros"] ?? 0) + Number(c.total ?? 0),
      }),
      {},
    ),
  )
    .map(([nome, valor]) => ({ nome, valor: Number(valor) }))
    .sort((x, y) => y.valor - x.valor);
  const itensOs = dashboardData?.itensOs ?? [];
  const produtosMaisVendidos = Object.entries(
    itensOs.reduce((acc: Record<string, { qtd: number; valor: number }>, i: any) => {
      const k = (i.descricao || "—").slice(0, 40);
      const prev = acc[k] ?? { qtd: 0, valor: 0 };
      acc[k] = {
        qtd: prev.qtd + Number(i.quantidade ?? 0),
        valor: prev.valor + Number(i.valor_total ?? 0),
      };
      return acc;
    }, {}),
  )
    .map(([produto, v]) => ({ produto, qtd: (v as any).qtd, valor: (v as any).valor }))
    // Sem preço (operacional) o valor é sempre 0: ordena pela quantidade.
    .sort((a, b) => (canSeePrices ? b.valor - a.valor : b.qtd - a.qtd))
    .slice(0, 8);
  const retrabalhoPorSetor = Object.entries(
    (dashboardData?.ocorrencias ?? [])
      .filter((o: any) => o.retrabalho)
      .reduce(
        (acc: Record<string, number>, o: any) => ({
          ...acc,
          [o.setor || "Sem setor"]: (acc[o.setor || "Sem setor"] ?? 0) + 1,
        }),
        {},
      ),
  ).map(([setor, qtd]) => ({ setor, qtd }));
  // Zerado e "no mínimo ou abaixo, com saldo" são dois problemas (nunca carregado
  // × repor) e o lembrete diário já os separa; o painel dizia 18 "abaixo do mínimo"
  // contando só os zerados e escondia os 6 que ainda têm saldo.
  const semEstoque = materiais.filter((m: any) => Number(m.estoque ?? 0) <= 0).length;
  const noMinimo = materiais.filter(
    (m: any) => Number(m.estoque ?? 0) > 0 && Number(m.estoque ?? 0) <= Number(m.estoque_minimo ?? 0),
  ).length;
  const criticos = semEstoque + noMinimo;
  // Com saldo e no mínimo primeiro (é o que ainda dá para repor antes de faltar); depois os zerados.
  const materiaisCriticos = [...materiais]
    .filter((m: any) => Number(m.estoque ?? 0) <= 0 || Number(m.estoque ?? 0) <= Number(m.estoque_minimo ?? 0))
    .sort(
      (a: any, b: any) =>
        Number(Number(a.estoque ?? 0) <= 0) - Number(Number(b.estoque ?? 0) <= 0) || String(a.nome).localeCompare(String(b.nome), "pt-BR"),
    );
  const wppNaoLidas = conversas.reduce((s: number, c: any) => s + Number(c.nao_lidas ?? 0), 0);

  return (
    <div className="space-y-4">
      {/* Sem chips "Live"/"v4.2" nem "telemetria": o balcão e a oficina não
          leem isso, e o painel não é um monitor de servidor. */}
      <SectionHeader
        ajuda={dicaTela("/dashboard")}
        breadcrumb="Início"
        title="Painel"
        description="O que está acontecendo hoje na produção e no comercial."
      />

      {/* Celular: atalhos de ação antes de qualquer número. No desktop o menu
          lateral já faz esse papel. */}
      {atalhos.length > 0 && (
        <nav aria-label="Atalhos" className="grid grid-cols-2 gap-3 md:hidden">
          {atalhos.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground active:bg-accent"
            >
              <a.icon className="h-5 w-5 shrink-0 text-[color:var(--bex-cyan)]" />
              <span className="leading-tight">{a.rotulo}</span>
            </Link>
          ))}
        </nav>
      )}

      {/* O destaque: o faturamento do mês, dia por dia. Quem não vê preço não recebe o cartão. */}
      <div className={canSeePrices ? "grid gap-4 xl:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)]" : "grid gap-4"}>
        {canSeePrices && (
          <FaturamentoDoMes
            os={os as any[]}
            hoje={today}
            lucro={canSeeFinancials ? lucroPrevistoRealMensal.at(-1) : undefined}
          />
        )}
        <div className={canSeePrices ? "grid gap-4 md:grid-cols-2 xl:grid-cols-1" : "grid gap-4"}>
          {canSeeFinancials && caixa.data && (
            <BexCard title="A receber em atraso">
              <p className="whitespace-nowrap text-3xl font-bold tabular-nums tracking-tight">{brlInteiro(caixa.data.atrasado)}</p>
              <p className="mb-4 text-sm text-muted-foreground">
                {caixa.data.em_aberto > 0
                  ? `${percentual((100 * caixa.data.atrasado) / caixa.data.em_aberto)} de tudo o que há para receber`
                  : "nada em aberto para receber"}
              </p>
              {caixa.data.em_aberto > 0 && (
                <div aria-hidden="true" className="mb-2 flex h-9 gap-1">
                  {caixa.data.atrasado > 0 && (
                    <span className="min-w-2 rounded-lg bg-[color:var(--chart-1)]" style={{ flex: caixa.data.atrasado }} />
                  )}
                  {caixa.data.em_aberto > caixa.data.atrasado && (
                    <span className="min-w-2 rounded-lg bg-[color:var(--chart-2)]" style={{ flex: caixa.data.em_aberto - caixa.data.atrasado }} />
                  )}
                </div>
              )}
              <Linha cor="var(--chart-1)" nome="Em atraso" valor={brlInteiro(caixa.data.atrasado)} />
              <Linha cor="var(--chart-2)" nome="Ainda no prazo" valor={brlInteiro(caixa.data.em_aberto - caixa.data.atrasado)} />
            </BexCard>
          )}
          <BexCard title="Retrabalho e perdas">
            {(() => {
              const nOcorrenciasRetrabalho = (dashboardData?.ocorrencias ?? []).filter((o: any) => o.retrabalho).length;
              const nOsRetrabalho = os.filter((o: any) => o.status === "retrabalho").length;
              const nPerdas = perdas.data?.n ?? 0;
              const semNada = nOcorrenciasRetrabalho === 0 && nOsRetrabalho === 0 && nPerdas === 0;
              return (
                <>
                  <Linha nome="Retrabalhos lançados" valor={nOcorrenciasRetrabalho} />
                  <Linha nome="OS em retrabalho" valor={nOsRetrabalho} />
                  <Linha
                    nome="Perdas de material"
                    valor={canSeeFinancials && perdas.data && nPerdas > 0 ? `${nPerdas} · ${brlInteiro(perdas.data.custo)}` : nPerdas}
                  />
                  {retrabalhoPorSetor.length > 0 && (
                    <ResponsiveContainer width="100%" height={160}>
                      <BarChart data={retrabalhoPorSetor}>
                        {grade}
                        <XAxis dataKey="setor" {...eixo} />
                        <YAxis {...eixo} width={32} allowDecimals={false} />
                        <Tooltip {...chartTooltipStyle} />
                        <Bar dataKey="qtd" name="Retrabalhos" fill="var(--chart-1)" maxBarSize={32} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                  {semNada ? (
                    // Zero honesto: o sistema não tem nenhuma ocorrência lançada, então
                    // "sem retrabalho" (em verde) era afirmar o que ninguém registrou.
                    <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-xs leading-relaxed">
                      Nada registrado: retrabalho e perda só aparecem aqui quando alguém lança. Refez uma peça? Lance em{" "}
                      <Link to="/ocorrencias" className="font-semibold underline underline-offset-2">Ocorrências</Link>. Perdeu material? Registre em{" "}
                      <Link to="/perdas" className="font-semibold underline underline-offset-2">Perdas</Link>.
                    </p>
                  ) : null}
                </>
              );
            })()}
          </BexCard>
        </div>
      </div>

      {/* Primeira coisa que quem responde pelo dinheiro tem de ver: falta
          quanto para pagar as contas do mês. No desktop fica logo abaixo do
          título; no celular os atalhos de ação continuam em cima, porque quem
          abre o painel no balcão precisa do toque, não do número. */}
      {canSeeFinancials && <MetaDoMes />}

      {/* Quanto entra e quanto sai: hoje, amanhã, 7 e 30 dias (Onda 4, 31/10/2026). */}
      {canSeeFinancials && <JanelasDeVencimento />}

      {canSeeFinancials && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)]">
          <ContasDoMes contas={contas.data} hoje={today} erro={contas.error ? mensagemErro(contas.error) : undefined} />
          {caixaDoMes && contas.data && (
            <SaldoDoMes entrou={caixaDoMes.entradas} saiu={caixaDoMes.saidas} contas={contas.data} />
          )}
        </div>
      )}

      {/* A meta de CADA vendedor, lado a lado (27/10/2026): só existia dentro de Financeiro. */}
      {canSeeFinancials && <MetasDaEquipe />}

      {/* O que o sistema espera de QUEM está logado. Cada papel vê só o que é
          dele; o bloco some quando não há nada pendente. */}
      <ResumoDoDia />

      <PendenciasDoMeuPapel />

      {/* A barra da meta do mês: só aparece para quem tem meta. */}
      <MinhaMeta />

      <MinhasComissoes />

      {/* Como ficou o preço do catálogo de brindes (pedido do dono, 10/10/2026):
          só admin e gestor — mostra custo ao lado do preço. */}
      <PrecoDoCatalogo />

      {/* Só para quem abre a fila: desde 06/10/2026 o operador não abre
          /avisos, e o aviso aqui seria uma porta para "Acesso restrito". */}
      {Number(avisosParados.data ?? 0) > 0 && podeAbrirRota("/avisos", hasPermission) && (
        <Link
          to="/avisos"
          className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm hover:bg-amber-500/15"
        >
          <BellRing className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600" />
          <span>
            <strong>
              {avisosParados.data === 1
                ? "1 aviso ao cliente não saiu"
                : `${avisosParados.data} avisos ao cliente não saíram`}
              .
            </strong>{" "}
            Arte pronta, serviço concluído e orçamento aprovado ficaram na fila sem canal
            de envio configurado. Abra para avisar à mão ou dar baixa.
          </span>
        </Link>
      )}

      {/* Orçamento enviado perto de vencer: avisar antes é mais barato que reenviar depois. */}
      {fraseDeValidade && podeAbrirRota("/orcamentos", hasPermission) && (
        <Link
          to="/orcamentos"
          data-testid="aviso-validade-orcamentos"
          className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm hover:bg-amber-500/15"
        >
          <CalendarClock className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600" />
          <span>
            <strong>{fraseDeValidade}.</strong> Abra o quadro, coluna Enviado: cada cartão diz em quantos
            dias vence. Ligue para o cliente ou reenvie antes de vencer.
          </span>
        </Link>
      )}

      {/* KPIs operacionais */}
      <GrupoDeIndicadores titulo="Operação">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4">
          <KpiCard label="Clientes ativos" value={clientes.data ?? "—"} icon={Users} tone="cyan" />
          <KpiCard label="Orçamentos abertos" value={orcamentos.data ?? "—"} icon={FileText} tone="cyan" />
          <KpiCard label="OS em andamento" value={osAbertas.data ?? "—"} icon={ClipboardList} tone="lime" />
          <KpiCard
            label="OS atrasadas"
            value={osAtrasadas.data ?? 0}
            icon={AlertTriangle}
            tone={Number(osAtrasadas.data ?? 0) > 0 ? "magenta" : "muted"}
            hint={osAtrasadas.data ? "requer atenção imediata" : "no prazo"}
          />
          {/* Estes dois vinham escritos no código ("3/5" e "3") desde sempre e
              não mudavam com o banco. Número inventado em painel é pior que
              número ausente: ninguém confere, e ele contamina a leitura do
              resto da tela. Agora são contas reais. */}
          <KpiCard
            label="Máquinas cadastradas"
            value={maquinasAtivas.data ?? "—"}
            icon={Factory}
            tone="cyan"
            hint="ocupação exige apontamento de produção"
          />
          <KpiCard
            label="Artes p/ aprovação"
            value={artesAguardando.data ?? "—"}
            icon={Palette}
            tone={Number(artesAguardando.data ?? 0) > 0 ? "magenta" : "muted"}
          />
          <KpiCard
            label="Estoque crítico"
            value={criticos}
            icon={Package}
            tone={criticos > 0 ? "magenta" : "muted"}
            hint={`${semEstoque} zerado(s) · ${noMinimo} no mínimo, com saldo`}
          />
          <KpiCard label="WhatsApp não lidas" value={wppNaoLidas} icon={MessageCircle} tone="lime" />
        </div>
      </GrupoDeIndicadores>

      {canSeeFinancials && (
        <GrupoDeIndicadores titulo="Caixa, dinheiro que entrou">
          {caixa.error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
              Não consegui ler o caixa agora: {mensagemErro(caixa.error)}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4">
              <KpiCard
                label="Recebido hoje"
                value={caixa.data ? brlInteiro(caixa.data.recebido_hoje) : "—"}
                icon={Wallet}
                tone="lime"
                hint={
                  caixa.data?.ultimo_recebimento_em
                    ? `último recebimento ${new Date(caixa.data.ultimo_recebimento_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
                    : "nenhum recebimento ainda"
                }
              />
              <KpiCard
                label="Recebido no mês"
                value={caixa.data ? brlInteiro(caixa.data.recebido_mes) : "—"}
                icon={DollarSign}
                tone="lime"
                hint={
                  caixa.data
                    ? `${caixa.data.recebimentos_mes} recebimento(s) · mês passado ${brlInteiro(caixa.data.recebido_mes_anterior)}`
                    : undefined
                }
              />
              <KpiCard
                label="A receber"
                value={caixa.data ? brlInteiro(caixa.data.em_aberto) : "—"}
                icon={Receipt}
                tone="cyan"
                hint={
                  caixa.data
                    ? `${caixa.data.parcelas_em_aberto} parcela(s)` +
                      (caixa.data.parcelas_sem_vencimento > 0 ? ` · ${caixa.data.parcelas_sem_vencimento} sem vencimento` : "")
                    : undefined
                }
              />
              <KpiCard
                label="Atrasado"
                value={caixa.data ? brlInteiro(caixa.data.atrasado) : "—"}
                icon={AlertTriangle}
                tone={caixa.data && caixa.data.atrasado > 0 ? "magenta" : "muted"}
                hint={
                  caixa.data && caixa.data.parcelas_sem_vencimento > 0
                    ? "parcela sem vencimento nunca aparece aqui"
                    : "vencido e ainda não recebido"
                }
              />
            </div>
          )}
        </GrupoDeIndicadores>
      )}

      {/* KPIs financeiros — conectados às vw_dashboard_* */}
      {canSeeFinancials && (
        <GrupoDeIndicadores titulo="Financeiro, desde o início">
          <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4">
            <KpiCard
              label="Faturamento"
              value={dashViews?.financeiro?.faturamento != null ? `R$ ${Number(dashViews.financeiro.faturamento).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}` : "—"}
              icon={DollarSign}
              tone="lime"
              hint="valor das OS vendidas — não é dinheiro recebido"
            />
            <KpiCard
              label="Lucro"
              value={dashViews?.financeiro?.lucro != null ? `R$ ${Number(dashViews.financeiro.lucro).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}` : "—"}
              delta={dashViews?.financeiro?.margem != null ? percentual(Number(dashViews.financeiro.margem)) : undefined}
              icon={TrendingUp}
              tone="lime"
              // A margem vem só das OS com custo lançado. Sem dizer a base, a
              // média de um subconjunto se apresentava como o todo — e sem
              // nenhuma, o painel mostrava 0%, que se lê "trabalhamos de graça".
              hint={coberturaDoCusto(dashViews?.financeiro?.os_com_custo, dashViews?.financeiro?.os_total)}
            />
            <KpiCard
              label="Ticket médio"
              value={dashViews?.comercial?.ticket_medio != null ? `R$ ${Number(dashViews.comercial.ticket_medio).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}` : "—"}
              icon={Receipt}
              tone="cyan"
              // Média do que o cliente APROVOU no mês (era a média do custo de todo orçamento,
              // inclusive rascunho e recusado: R$ 473 contra R$ 381 de verdade).
              hint={
                dashViews?.comercial?.orcamentos_mes
                  ? `média dos aprovados no mês · ${dashViews.comercial.orcamentos_mes} orçamentos criados`
                  : "média dos aprovados no mês"
              }
            />
            <KpiCard
              label="Custo total"
              value={dashViews?.financeiro?.custo != null ? `R$ ${Number(dashViews.financeiro.custo).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}` : "—"}
              icon={Wallet}
              tone="cyan"
              hint={dashViews?.financeiro?.custo == null ? "nenhum custo lançado ainda" : "só o que foi lançado"}
            />
          </div>
        </GrupoDeIndicadores>
      )}

      {/* KPIs 3D + prazos + qualidade */}
      <GrupoDeIndicadores titulo="Impressão 3D, prazos e qualidade">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 lg:grid-cols-4">
          <KpiCard
            label="Impressões 3D"
            value={dashViews?.impressao3d?.jobs ?? 0}
            icon={Factory}
            tone="cyan"
            hint={dashViews?.impressao3d?.horas_impressas != null ? `${Number(dashViews.impressao3d.horas_impressas).toFixed(1)}h impressas` : "sem produção"}
          />
          <KpiCard
            label="Falhas 3D"
            value={dashViews?.impressao3d?.falhas ?? 0}
            icon={AlertTriangle}
            tone={(dashViews?.impressao3d?.falhas ?? 0) > 0 ? "magenta" : "muted"}
            hint={dashViews?.impressao3d?.gramas_consumidas != null ? `${Number(dashViews.impressao3d.gramas_consumidas).toFixed(0)}g consumidos` : "—"}
          />
          <KpiCard
            label="OS com prazo vencido"
            value={dashViews?.prazos?.atrasadas ?? 0}
            icon={AlertTriangle}
            tone={(dashViews?.prazos?.atrasadas ?? 0) > 0 ? "magenta" : "lime"}
            hint="prazo de entrega já passou"
          />
          <KpiCard
            label="Inspeções aprovadas"
            value={(() => {
              const q: any[] = (dashViews?.qualidade as any[]) ?? [];
              const ok = q.filter((r: any) => r.resultado === "aprovado" || r.resultado === "aprovado_com_ressalva").reduce((s, r) => s + Number(r.inspecoes ?? 0), 0);
              const total = q.reduce((s, r) => s + Number(r.inspecoes ?? 0), 0);
              return total > 0 ? `${ok}/${total}` : "—";
            })()}
            icon={ClipboardList}
            tone="lime"
            hint="qualidade"
          />
        </div>
      </GrupoDeIndicadores>


      {/* Charts row 1 — dinheiro. Faturamento é preço de venda (canSeePrices);
          lucro é custo/margem (canSeeFinancials). Sem permissão o card some:
          linha reta em R$ 0 é número inventado, não gráfico. */}
      {canSeePrices && (
      // Vendedor vê só o faturamento: sem o card de lucro a linha fecha em
      // 1 coluna para o gráfico não ficar em meia largura ao lado de um vazio.
      <div className={canSeeFinancials ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
        <BexCard title="Faturamento em 12 meses" nota="Valor das OS vendidas em cada mês">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={faturamentoMensal} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              {grade}
              <XAxis dataKey="mes" {...eixo} />
              <YAxis {...eixo} width={56} tickFormatter={mil} />
              <Tooltip {...chartTooltipStyle} formatter={(v) => [brlInteiro(Number(v)), "Faturamento"]} />
              <Area
                type="linear"
                dataKey="faturamento"
                stroke="var(--chart-1)"
                strokeWidth={2.5}
                fill="var(--chart-1)"
                fillOpacity={0.14}
                dot={{ r: 3, fill: "var(--chart-1)", strokeWidth: 0, fillOpacity: 1 }}
                activeDot={{ r: 6 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </BexCard>

        {canSeeFinancials && (
        <BexCard title="Lucro previsto e real" nota="Só as OS com o custo completo, últimos 6 meses">
          {!haComparacao ? (
            <div className="flex h-[280px] flex-col items-center justify-center gap-1 px-6 text-center text-sm text-muted-foreground">
              <span className="font-medium text-foreground/80">Nenhuma OS com custo lançado para comparar nos últimos 6 meses</span>
              <span className="text-xs">
                O lucro real só existe depois que o custo é registrado — pela baixa de material ou
                pelo apontamento de máquina. OS em andamento com só parte do custo lançado ficam de
                fora: o lucro delas ainda não pagou o que falta. A comparação aparece quando a
                primeira OS tiver o custo completo.
              </span>
            </div>
          ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={lucroPrevistoRealMensal} barGap={2} margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
              {grade}
              <XAxis dataKey="mes" {...eixo} />
              <YAxis {...eixo} width={56} tickFormatter={mil} />
              <Tooltip {...chartTooltipStyle} formatter={(v) => brlInteiro(Number(v))} />
              {legenda}
              <Bar dataKey="previsto" name="Previsto" fill="var(--chart-2)" maxBarSize={22} radius={[4, 4, 0, 0]} />
              <Bar dataKey="real" name="Real" fill="var(--chart-1)" maxBarSize={22} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          )}
        </BexCard>
        )}
      </div>
      )}

      {/* Entradas × saídas e custo só para quem vê financeiro; sem eles sobra
          a linha da operação, que todos veem. */}
      {canSeeFinancials && (
        <div className="grid gap-4 lg:grid-cols-2">
          <BexCard title="Entradas e saídas" nota="Dinheiro que entrou e saiu, últimos 6 meses">
            {fluxo.error ? (
              <p role="alert" className="text-sm text-destructive">Não consegui ler o caixa agora: {mensagemErro(fluxo.error)}</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={fluxo.data ?? []} barGap={2} margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
                  {grade}
                  <XAxis dataKey="mes" {...eixo} />
                  <YAxis {...eixo} width={56} tickFormatter={mil} />
                  <Tooltip {...chartTooltipStyle} formatter={(v) => brlInteiro(Number(v))} />
                  {legenda}
                  <Bar dataKey="entradas" name="Entradas" fill="var(--chart-1)" maxBarSize={22} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="saidas" name="Saídas" fill="var(--chart-2)" maxBarSize={22} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </BexCard>
          <BexCard title="Custo por categoria" nota="Só o que foi lançado">
            <BarrasComValor dados={custoPorCategoria} formatar={brlInteiro} vazio="Nenhum custo lançado ainda." />
          </BexCard>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <BexCard title="OS em aberto por etapa" nota="As mesmas colunas do Quadro de produção">
          <BarrasComValor
            dados={etapas.map((e) => ({ nome: e.etapa, valor: e.qtd }))}
            formatar={(n) => `${n} OS`}
            vazio="Nenhuma OS em aberto."
          />
        </BexCard>
        <BexCard title="Tempo médio por etapa" nota="Dias que a OS ficou em cada etapa, últimos 90 dias">
          {tempoDasEtapas.error ? (
            <p role="alert" className="text-sm text-destructive">Não consegui ler o histórico agora: {mensagemErro(tempoDasEtapas.error)}</p>
          ) : tempoDasEtapas.data ? (
            <BarrasComValor
              dados={tempoDasEtapas.data.map((e) => ({ nome: e.etapa, valor: e.dias }))}
              formatar={(n) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "dia" : "dias"}`}
              vazio="Nenhuma OS mudou de etapa nesse período."
            />
          ) : (
            <Carregando linhas={4} />
          )}
        </BexCard>
        <BexCard title="Produtos mais vendidos" nota={canSeePrices ? "Valor vendido em cada produto" : "Quantidade vendida"}>
          <Ranking
            coluna="Produto"
            colunaQtd={canSeePrices ? "Quantidade" : undefined}
            colunaValor={canSeePrices ? "Vendido" : "Quantidade"}
            linhas={produtosMaisVendidos.slice(0, 6).map((p) => {
              const qtd = p.qtd.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
              return { nome: p.produto, qtd, valor: canSeePrices ? brlInteiro(p.valor) : qtd };
            })}
            vazio="Nenhum item vendido ainda."
          />
        </BexCard>
        <BexCard title="Horas por máquina" nota="Apontamentos encerrados, últimos 30 dias">
          {usoDasMaquinas.error ? (
            <p role="alert" className="text-sm text-destructive">Não consegui ler os apontamentos agora: {mensagemErro(usoDasMaquinas.error)}</p>
          ) : usoDasMaquinas.data ? (
            <Ranking
              coluna="Máquina"
              colunaValor="Horas"
              linhas={horasDasMaquinas.map((m) => ({ nome: m.maquina, valor: `${m.horas.toLocaleString("pt-BR")} h` }))}
              vazio="Ninguém apontou hora de máquina nesse período. O gráfico aparece quando a equipe iniciar e encerrar o trabalho na OS."
            />
          ) : (
            <Carregando linhas={4} />
          )}
        </BexCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <BexCard title="Conversas recentes do WhatsApp">
          <div className="space-y-2">
            {conversas.slice(0, 5).map((c: any) => (
              <div key={c.id} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0">
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{nomeDaConversa(c)}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {resumoDaConversa(c.ultima_mensagem)}
                  </div>
                </div>
                {c.nao_lidas > 0 && <StatusChip label={String(c.nao_lidas)} tone="lime" />}
              </div>
            ))}
            {conversas.length === 0 && <StatusChip label="Sem conversas" tone="muted" />}
          </div>
        </BexCard>

        <BexCard title="Estoque crítico">
          <div className="space-y-2">
            {/* A mesma conta do cartão "Estoque crítico" (zerados + no mínimo com saldo): a lista
                só mostrava os zerados e escondia os que ainda têm saldo e já pedem reposição. */}
            {materiaisCriticos.map((m: any) => (
              <div key={m.id} className="flex items-center justify-between border-b border-border/60 pb-2 last:border-0">
                <div>
                  <div className="text-sm font-medium">{m.nome}</div>
                  <div className="text-xs text-muted-foreground">
                    {Number(m.estoque ?? 0) <= 0
                      ? "Zerado"
                      : `No mínimo ou abaixo (mínimo ${Number(m.estoque_minimo ?? 0).toLocaleString("pt-BR")})`}
                  </div>
                </div>
                <StatusChip
                  label={`${Number(m.estoque ?? 0).toLocaleString("pt-BR")} ${m.unidade}`}
                  tone={Number(m.estoque ?? 0) <= 0 ? "magenta" : "amber"}
                />
              </div>
            ))}
            {materiaisCriticos.length === 0 && <StatusChip label="Sem itens críticos" tone="lime" />}
          </div>
        </BexCard>
      </div>
    </div>
  );
}
