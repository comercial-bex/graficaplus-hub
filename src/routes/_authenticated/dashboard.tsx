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
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { percentual } from "@/lib/percentual";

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

const chartTooltipStyle = {
  contentStyle: {
    background: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: "0.5rem",
    fontSize: "12px",
    fontFamily: "var(--font-mono)",
  },
};

const CMYK = {
  cyan: "#00d4ff",
  magenta: "#e91e63",
  lime: "#a8ff2e",
  amber: "#ffb020",
  violet: "#8b5cf6",
};
const PIE_COLORS = [CMYK.cyan, CMYK.magenta, CMYK.lime, CMYK.amber, CMYK.violet, "#64748b"];

function BexCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <CardTitle className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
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
          supabase.from("maquinas").select("nome"),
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
      return d.getFullYear() === ano && d.getMonth() === mesIndice;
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
  const osPorStatus = Object.entries(
    os.reduce(
      (acc: Record<string, number>, o: any) => ({ ...acc, [o.status]: (acc[o.status] ?? 0) + 1 }),
      {},
    ),
  ).map(([name, value], i) => ({ name, value, color: PIE_COLORS[i % PIE_COLORS.length] }));
  const custoPorCategoria = Object.entries(
    custos.reduce(
      (acc: Record<string, number>, c: any) => ({
        ...acc,
        [c.categoria || "Outros"]: (acc[c.categoria || "Outros"] ?? 0) + Number(c.total ?? 0),
      }),
      {},
    ),
  ).map(([name, value], i) => ({ name, value, color: PIE_COLORS[i % PIE_COLORS.length] }));
  const tempoMedioPorEtapa = osPorStatus.map((s) => ({ etapa: s.name, horas: s.value }));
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
  const producaoPorMaquina = (dashboardData?.maquinas ?? [])
    .map((m: any) => ({ maquina: m.nome, horas: 0 }))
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
    <div className="space-y-8">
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

      {/* Primeira coisa que quem responde pelo dinheiro tem de ver: falta
          quanto para pagar as contas do mês. No desktop fica logo abaixo do
          título; no celular os atalhos de ação continuam em cima, porque quem
          abre o painel no balcão precisa do toque, não do número. */}
      {canSeeFinancials && <MetaDoMes />}

      {/* Quanto entra e quanto sai: hoje, amanhã, 7 e 30 dias (Onda 4, 31/10/2026). */}
      {canSeeFinancials && <JanelasDeVencimento />}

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
      <section className="space-y-3">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>Operação</span>
          <span className="h-px flex-1 bg-border" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard label="Clientes ativos" value={clientes.data ?? "—"} icon={Users} tone="cyan" />
          <KpiCard label="Orçamentos abertos" value={orcamentos.data ?? "—"} icon={FileText} tone="cyan" />
          <KpiCard label="OS em andamento" value={osAbertas.data ?? "—"} icon={ClipboardList} tone="lime" />
          <KpiCard
            label="OS atrasadas"
            value={osAtrasadas.data ?? 0}
            icon={AlertTriangle}
            tone="magenta"
            hint={osAtrasadas.data ? "requer atenção imediata" : "no prazo"}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
      </section>

      {canSeeFinancials && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>Caixa · dinheiro que entrou</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          {caixa.error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
              Não consegui ler o caixa agora: {mensagemErro(caixa.error)}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
        </section>
      )}

      {/* KPIs financeiros — conectados às vw_dashboard_* */}
      {canSeeFinancials && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>Financeiro · views oficiais</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
        </section>
      )}

      {/* KPIs 3D + prazos + qualidade */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>Impressão 3D · Prazos · Qualidade</span>
          <span className="h-px flex-1 bg-border" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard
            label="Jobs 3D"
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
            label="OS atrasadas (view)"
            value={dashViews?.prazos?.atrasadas ?? 0}
            icon={AlertTriangle}
            tone={(dashViews?.prazos?.atrasadas ?? 0) > 0 ? "magenta" : "lime"}
            hint="vw_dashboard_prazos"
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
      </section>


      {/* Charts row 1 — dinheiro. Faturamento é preço de venda (canSeePrices);
          lucro é custo/margem (canSeeFinancials). Sem permissão o card some:
          linha reta em R$ 0 é número inventado, não gráfico. */}
      {canSeePrices && (
      // Vendedor vê só o faturamento: sem o card de lucro a linha fecha em
      // 1 coluna para o gráfico não ficar em meia largura ao lado de um vazio.
      <div className={canSeeFinancials ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
        <BexCard title="Faturamento · 12 meses">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={faturamentoMensal}>
              <defs>
                <linearGradient id="fatGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CMYK.cyan} stopOpacity={0.6} />
                  <stop offset="95%" stopColor={CMYK.cyan} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <Tooltip {...chartTooltipStyle} />
              <Area type="monotone" dataKey="faturamento" stroke={CMYK.cyan} strokeWidth={2} fill="url(#fatGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </BexCard>

        {canSeeFinancials && (
        <BexCard title="Lucro · previsto vs real">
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
            <BarChart data={lucroPrevistoRealMensal}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <Tooltip {...chartTooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "12px", fontFamily: "var(--font-mono)" }} formatter={(v) => <span style={{ color: "var(--foreground)" }}>{v}</span>} />
              <Bar dataKey="previsto" fill="var(--muted-foreground)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="real" fill={CMYK.lime} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          )}
        </BexCard>
        )}
      </div>
      )}

      {/* Charts row 2 — "Custo · categoria" só para quem vê financeiro; sem
          ele a linha fecha em 2 colunas para não sobrar buraco. */}
      <div className={canSeeFinancials ? "grid gap-4 lg:grid-cols-3" : "grid gap-4 lg:grid-cols-2"}>
        <BexCard title="OS por status">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={osPorStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45}>
                {osPorStatus.map((e) => (
                  <Cell key={e.name} fill={e.color} />
                ))}
              </Pie>
              <Tooltip {...chartTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {osPorStatus.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                {s.name}
              </span>
            ))}
            {osPorStatus.length === 0 && <StatusChip label="sem dados" tone="muted" />}
          </div>
        </BexCard>

        {canSeeFinancials && (
        <BexCard title="Custo · categoria">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={custoPorCategoria} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={45}>
                {custoPorCategoria.map((e) => (
                  <Cell key={e.name} fill={e.color} />
                ))}
              </Pie>
              <Tooltip {...chartTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {custoPorCategoria.map((s) => (
              <span key={s.name} className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                {s.name}
              </span>
            ))}
            {custoPorCategoria.length === 0 && <StatusChip label="sem dados" tone="muted" />}
          </div>
        </BexCard>
        )}

        <BexCard title="Tempo médio · etapa (h)">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={tempoMedioPorEtapa}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="etapa" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <Tooltip {...chartTooltipStyle} />
              <Line type="monotone" dataKey="horas" stroke={CMYK.magenta} strokeWidth={2} dot={{ fill: CMYK.magenta }} />
            </LineChart>
          </ResponsiveContainer>
        </BexCard>
      </div>

      {/* Charts row 3 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <BexCard title="Produtos · mais vendidos">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={produtosMaisVendidos} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <YAxis dataKey="produto" type="category" width={110} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <Tooltip {...chartTooltipStyle} />
              <Bar dataKey="qtd" fill={CMYK.cyan} radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </BexCard>

        <BexCard title="Produção · horas por máquina">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={producaoPorMaquina}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="maquina" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
              <Tooltip {...chartTooltipStyle} />
              <Bar dataKey="horas" fill={CMYK.amber} radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </BexCard>
      </div>

      {/* Row 4 */}
      <div className="grid gap-4 lg:grid-cols-3">
        <BexCard title="Retrabalho e perdas">
          {(() => {
            const nOcorrenciasRetrabalho = (dashboardData?.ocorrencias ?? []).filter((o: any) => o.retrabalho).length;
            const nOsRetrabalho = os.filter((o: any) => o.status === "retrabalho").length;
            const nPerdas = perdas.data?.n ?? 0;
            const semNada = nOcorrenciasRetrabalho === 0 && nOsRetrabalho === 0 && nPerdas === 0;
            return (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md border border-border bg-muted/40 p-2">
                    <div className="font-mono text-xl font-bold tabular-nums">{nOcorrenciasRetrabalho}</div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">retrabalhos</div>
                  </div>
                  <div className="rounded-md border border-border bg-muted/40 p-2">
                    <div className="font-mono text-xl font-bold tabular-nums">{nOsRetrabalho}</div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">OS em retrabalho</div>
                  </div>
                  <div className="rounded-md border border-border bg-muted/40 p-2">
                    <div className="font-mono text-xl font-bold tabular-nums">{nPerdas}</div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      perdas{canSeeFinancials && perdas.data ? ` · R$ ${perdas.data.custo.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}` : ""}
                    </div>
                  </div>
                </div>
                {retrabalhoPorSetor.length > 0 && (
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={retrabalhoPorSetor}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="setor" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} />
                      <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} allowDecimals={false} />
                      <Tooltip {...chartTooltipStyle} />
                      <Bar dataKey="qtd" fill={CMYK.magenta} radius={[3, 3, 0, 0]} />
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

        <BexCard title="WhatsApp · conversas recentes">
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

        <BexCard title="Estoque · críticos">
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
