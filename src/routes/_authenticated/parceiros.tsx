/* eslint-disable @typescript-eslint/no-explicit-any */
import { AvisoDoLink } from "@/components/relacionados/aviso-do-link";
import { buscaPorId } from "@/domain/relacionados/filtro-do-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Coins,
  ExternalLink,
  Handshake,
  KeyRound,
  MoreHorizontal,
  Plus,
  Settings2,
  ShoppingBag,
  Trophy,
  UserX,
} from "lucide-react";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { FilaDeAprovacao } from "@/components/parceiro/fila-de-aprovacao";
import { KpiCard } from "@/components/bex/KpiCard";
import { StatusChip } from "@/components/bex/StatusChip";
import { Dica, DicaIcone } from "@/components/bex/Dica";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { NovoParceiroDialog } from "@/components/parceiros/novo-parceiro-dialog";
import { AcessoDialog } from "@/components/parceiros/acesso-dialog";
import { CadastroDialog, CreditoDialog } from "@/components/parceiros/ajustes-dialogs";
import { MetasTab } from "@/components/parceiros/metas-tab";
import { OfertasTab } from "@/components/parceiros/ofertas-tab";
import { NiveisTab } from "@/components/parceiros/niveis-tab";
import { ProgramaTab } from "@/components/parceiros/programa-tab";
import { RecompensasTab } from "@/components/parceiros/recompensas-tab";
import { ContadorTab } from "@/components/parceiros/contador-tab";
import { ComoComecar } from "@/components/parceiros/como-comecar";
import { RamoDoParceiroLinha, type RamoDoParceiro } from "@/components/parceiros/ramo-do-parceiro";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { dicaAcao, dicaCampo, dicaTela } from "@/lib/dicas";
import { mensagemErro } from "@/lib/erros";
import { fromFinancialView } from "@/lib/supabase-financial-views";
import { resumoDosParceiros, type ResumoDoParceiro } from "@/lib/parceiro-api";
import { brl } from "@/domain/parceiros/preco";
import { sinalDeRetencao } from "@/domain/parceiros/retencao";
import { AvisosTab } from "@/components/parceiros/avisos-tab";
import { AtendimentoDosParceiros } from "@/components/parceiros/atendimento-dos-parceiros";

export const Route = createFileRoute("/_authenticated/parceiros")({
  head: () => ({
    meta: [
      { title: "Parceiros — BEX PRINT OS" },
      {
        name: "description",
        content: "Gestão de parceiros, validação cadastral e avisos da Bex Print.",
      },
      { property: "og:title", content: "Parceiros — BEX PRINT OS" },
      {
        property: "og:description",
        content: "Gestão da rede de parceiros e terceirizados da Bex Print.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  // `?parceiro=<id>`: a rede abre só com aquele parceiro.
  validateSearch: (busca: Record<string, unknown>): { parceiro?: string } => buscaPorId(busca, "parceiro"),
  component: ParceirosPage,
});

type PedidoParaOs = {
  id: string;
  numero: number;
  titulo: string;
  cliente_id: string;
  created_at: string;
  valor_total?: number | null;
};

function ParceirosPage() {
  const { hasPermission, canSeeFinancials, canSeePrices, nivelDeVisao } = useAuth();
  const qc = useQueryClient();
  const podeEditar = hasPermission("parceiros.manage");
  const { parceiro: parceiroDoLink } = Route.useSearch();
  const navegar = Route.useNavigate();
  const [novo, setNovo] = useState(false);
  const [acesso, setAcesso] = useState<ResumoDoParceiro | null>(null);
  const [credito, setCredito] = useState<ResumoDoParceiro | null>(null);
  const [cadastro, setCadastro] = useState<ResumoDoParceiro | null>(null);
  const [aValidar, setAValidar] = useState(false);

  const {
    data: parceiros = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ["parceiros-resumo"],
    queryFn: resumoDosParceiros,
  });

  const { data: ramos = [] } = useQuery({
    queryKey: ["parceiros-ramo"],
    queryFn: async (): Promise<RamoDoParceiro[]> => {
      const { data, error: erro } = await supabase
        .from("parceiros")
        .select("id, ramo_atuacao, ramo_outro, comprovacao_url, validado_em");
      if (erro) throw erro;
      return (data ?? []) as RamoDoParceiro[];
    },
  });
  const ramoPorId = useMemo(() => new Map(ramos.map((r) => [r.id, r])), [ramos]);

  const comSinal = useMemo(
    () =>
      parceiros
        .map((p) => ({ parceiro: p, sinal: sinalDeRetencao(p) }))
        .sort(
          (a, b) =>
            b.sinal.urgencia - a.sinal.urgencia ||
            a.parceiro.nome.localeCompare(b.parceiro.nome, "pt-BR"),
        ),
    [parceiros],
  );

  // Pedido de parceiro nasce como orçamento aprovado; alguém precisa gerar a OS.
  const clientes = parceiros.map((p) => p.cliente_id);
  const { data: pedidosParaOs = [] } = useQuery({
    queryKey: ["parceiros-pedidos-sem-os", clientes, nivelDeVisao],
    enabled: clientes.length > 0 && hasPermission("orcamentos.read"),
    queryFn: async (): Promise<PedidoParaOs[]> => {
      // valor_total é preço de venda: existe nas views comercial e financeiro, não na operacional.
      // Pedir a coluna a uma view que não a tem derruba a consulta inteira (PostgREST).
      const { data, error: erro } = await fromFinancialView("orcamentos", nivelDeVisao)
        .select(
          canSeePrices
            ? "id, numero, titulo, cliente_id, created_at, valor_total"
            : "id, numero, titulo, cliente_id, created_at",
        )
        .in("cliente_id", clientes)
        .eq("status", "aprovado")
        .is("os_id", null)
        .order("created_at");
      if (erro) throw erro;
      const pedidos = (data ?? []) as PedidoParaOs[];
      if (pedidos.length === 0) return pedidos;
      // Os que alguém já decidiu que não viram OS. `sem_os_motivo` só existe na tabela, não nas views.
      const { data: encerrados, error: erroEncerrados } = await supabase
        .from("orcamentos")
        .select("id")
        .in(
          "id",
          pedidos.map((p) => p.id),
        )
        .not("sem_os_motivo", "is", null);
      if (erroEncerrados) throw erroEncerrados;
      const fora = new Set((encerrados ?? []).map((o) => o.id));
      return pedidos.filter((p) => !fora.has(p.id));
    },
  });

  const ativos = parceiros.filter((p) => p.status === "ativo");
  const semLogin = ativos.filter((p) => !p.usuario_email).length;
  const emRisco = comSinal.filter((x) =>
    ["esfriando", "parado", "sem_compra"].includes(x.sinal.chave),
  ).length;
  const aEntregar = parceiros.reduce((s, p) => s + Number(p.conquistas_a_entregar || 0), 0);
  const compras30 = parceiros.reduce((s, p) => s + Number(p.compras_30d || 0), 0);
  const nomePorCliente = new Map(parceiros.map((p) => [p.cliente_id, p.nome]));

  return (
    <div className="space-y-6">
      <SectionHeader
        breadcrumb="Comercial"
        title="Parceiros"
        description="Parceiros que compram da gráfica e vendem com a própria marca."
        ajuda={dicaTela("/parceiros")}
        actions={
          podeEditar ? (
            <Dica texto={dicaAcao("/parceiros", "novo parceiro")}>
              <Button onClick={() => setNovo(true)}>
                <Plus className="mr-1 h-4 w-4" /> Novo parceiro
              </Button>
            </Dica>
          ) : null
        }
      />

      {/* Quem chegou pelo link de convite e ainda não foi liberado. Fica antes
          das abas porque é a única coisa aqui que trava alguém do lado de fora. */}
      <FilaDeAprovacao podeAprovar={podeEditar} />

      <Tabs defaultValue="rede">
        <div className="overflow-x-auto">
          <TabsList>
            <TabsTrigger value="rede">Rede</TabsTrigger>
            <TabsTrigger value="avisos">Avisos</TabsTrigger>
            <TabsTrigger value="metas">Metas</TabsTrigger>
            <TabsTrigger value="ofertas">Ofertas</TabsTrigger>
            <TabsTrigger value="niveis">Níveis</TabsTrigger>
            <TabsTrigger value="programa">Indicação</TabsTrigger>
            <TabsTrigger value="recompensas">
              Recompensas{aEntregar > 0 ? ` (${aEntregar})` : ""}
            </TabsTrigger>
            {canSeeFinancials && <TabsTrigger value="contador">Contador</TabsTrigger>}
          </TabsList>
        </div>

        <TabsContent value="rede" className="space-y-6 pt-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Dica
              texto="Parceiros com o painel liberado. Suspenso e encerrado ficam de fora."
              className="w-full"
            >
              <KpiCard
                className="w-full"
                label="Parceiros ativos"
                value={ativos.length}
                hint={semLogin > 0 ? `${semLogin} sem login` : undefined}
                icon={Handshake}
              />
            </Dica>
            <Dica texto={dicaCampo("/parceiros", "compras 30 dias")} className="w-full">
              <KpiCard
                className="w-full"
                label="Compraram em 30 dias"
                value={canSeeFinancials ? brl(compras30) : "—"}
                hint={canSeeFinancials ? undefined : "visível para o financeiro"}
                icon={ShoppingBag}
                tone="magenta"
              />
            </Dica>
            <Dica
              texto="Sem comprar há mais de 30 dias, ou cadastrados há tempo e sem nenhum pedido. É a fila de quem ligar primeiro."
              className="w-full"
            >
              <KpiCard
                className="w-full"
                label="Esfriando ou parados"
                value={emRisco}
                icon={AlertTriangle}
                tone={emRisco > 0 ? "amber" : "muted"}
              />
            </Dica>
            <Dica texto={dicaAcao("/parceiros", "entregar recompensa")} className="w-full">
              <KpiCard
                className="w-full"
                label="Recompensas a entregar"
                value={aEntregar}
                icon={Trophy}
                tone={aEntregar > 0 ? "amber" : "muted"}
              />
            </Dica>
          </div>

          <AtendimentoDosParceiros />

          <ComoComecar
            parceiros={parceiros.length}
            comLogin={ativos.filter((p) => !!p.usuario_email).length}
            podeEditar={podeEditar}
          />

          {pedidosParaOs.length > 0 && (
            <section className="rounded-xl border border-[color:var(--bex-cyan)]/40 bg-[color:var(--bex-cyan)]/5 p-4">
              <p className="font-semibold">
                {pedidosParaOs.length}{" "}
                {pedidosParaOs.length === 1
                  ? "pedido de parceiro espera"
                  : "pedidos de parceiros esperam"}{" "}
                virar OS
              </p>
              <ul className="mt-2 divide-y divide-border text-sm">
                {pedidosParaOs.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">
                      nº {o.numero} · {nomePorCliente.get(o.cliente_id) ?? "Parceiro"} · {o.titulo}
                      {o.valor_total != null ? ` · ${brl(Number(o.valor_total))}` : ""}
                    </span>
                    <Link
                      to="/orcamentos/$id"
                      params={{ id: o.id }}
                      className="inline-flex shrink-0 items-center gap-1 text-[color:var(--bex-cyan)] hover:underline"
                    >
                      Abrir <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
          ) : error ? (
            <p className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
              {mensagemErro(error)}
            </p>
          ) : parceiros.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center">
              <Handshake className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-semibold">Nenhum parceiro ainda</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                Antes do primeiro: revise a aba Níveis. Depois cadastre o parceiro a partir de um
                cliente e crie o login dele — o painel já abre com a tabela do nível.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <Button
                variant={aValidar ? "default" : "outline"}
                onClick={() => setAValidar((v) => !v)}
                aria-pressed={aValidar}
              >
                A validar
              </Button>
              {parceiroDoLink && (
                <AvisoDoLink onVerTudo={() => void navegar({ search: {} })}>
                  {comSinal.some(({ parceiro: p }) => p.id === parceiroDoLink)
                    ? "Mostrando só um parceiro."
                    : "Esse parceiro não está nesta lista."}
                </AvisoDoLink>
              )}
              <ul className="space-y-3">
                {comSinal
                  .filter(({ parceiro: p }) => !parceiroDoLink || p.id === parceiroDoLink)
                  .filter(({ parceiro: p }) => !aValidar || !ramoPorId.get(p.id)?.validado_em)
                  .map(({ parceiro: p, sinal }) => (
                    <li key={p.id} className="rounded-xl border border-border bg-card p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-base font-semibold">{p.nome}</p>
                            {p.nivel?.nome && (
                              <span
                                className="rounded-full border px-2 py-0.5 text-xs font-medium"
                                style={{
                                  borderColor: p.nivel.cor ?? undefined,
                                  color: p.nivel.cor ?? undefined,
                                }}
                              >
                                {p.nivel.nome}
                                {p.nivel.fixado ? " · garantido" : ""}
                              </span>
                            )}
                            <StatusChip label={sinal.rotulo} tone={sinal.tom} />
                          </div>
                          <p className="mt-0.5 text-sm text-muted-foreground">{sinal.detalhe}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Cliente {p.cliente_nome}
                            {p.responsavel_nome
                              ? ` · atende ${p.responsavel_nome}`
                              : " · sem atendente"}
                            {p.usuario_email ? ` · login ${p.usuario_email}` : " · sem login"}
                          </p>
                          <RamoDoParceiroLinha
                            dados={ramoPorId.get(p.id)}
                            podeValidar={podeEditar}
                          />
                        </div>
                        {podeEditar ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm" aria-label={`Ações de ${p.nome}`}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => setAcesso(p)}>
                                <KeyRound className="mr-2 h-4 w-4" />{" "}
                                {p.usuario_email ? "Trocar login" : "Dar acesso ao painel"}
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => setCredito(p)}>
                                <Coins className="mr-2 h-4 w-4" /> Ajustar crédito
                              </DropdownMenuItem>
                              <DropdownMenuItem onSelect={() => setCadastro(p)}>
                                {p.status === "ativo" ? (
                                  <Settings2 className="mr-2 h-4 w-4" />
                                ) : (
                                  <UserX className="mr-2 h-4 w-4" />
                                )}
                                Atendente, nível e situação
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to="/clientes/$id" params={{ id: p.cliente_id }}>
                                  <ExternalLink className="mr-2 h-4 w-4" /> Abrir cliente
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : null}
                      </div>

                      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
                        <Metrica
                          rotulo="Compras 30 dias"
                          valor={p.compras_30d == null ? "—" : brl(p.compras_30d)}
                        />
                        <Metrica rotulo="Orçamentos 30 dias" valor={String(p.orcamentos_30d)} />
                        <Metrica
                          rotulo="m² orçados 30 dias"
                          valor={Number(p.metragem_orcada_30d).toLocaleString("pt-BR", {
                            maximumFractionDigits: 1,
                          })}
                        />
                        <Metrica rotulo="Pedidos 30 dias" valor={String(p.pedidos_30d)} />
                        <Metrica rotulo="Crédito" valor={brl(p.saldo_credito)} />
                        <Metrica
                          rotulo="Último acesso"
                          valor={
                            p.ultimo_acesso_em
                              ? new Date(p.ultimo_acesso_em).toLocaleDateString("pt-BR")
                              : "nunca"
                          }
                        />
                      </dl>
                    </li>
                  ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Orçamentos e m² contam o que o parceiro orçou no painel dele — quanto trabalho ele está
            fazendo. Quem são os clientes dele não aparece aqui: a carteira é do parceiro.
          </p>
        </TabsContent>

        <TabsContent value="metas" className="pt-4">
          <MetasTab podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value="avisos" className="pt-4">
          <AvisosTab podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value="ofertas" className="pt-4">
          <OfertasTab podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value="niveis" className="pt-4">
          <NiveisTab podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value="programa">
          <ProgramaTab podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value="recompensas" className="pt-4">
          <RecompensasTab podeEditar={podeEditar} />
        </TabsContent>
        {canSeeFinancials && (
          <TabsContent value="contador" className="pt-4">
            <ContadorTab />
          </TabsContent>
        )}
      </Tabs>

      <NovoParceiroDialog
        aberto={novo}
        onOpenChange={setNovo}
        onCriado={async (id) => {
          // o passo seguinte natural é o login: abre direto, sem caçar na lista
          const lista = await qc.fetchQuery({
            queryKey: ["parceiros-resumo"],
            queryFn: resumoDosParceiros,
          });
          const criado = lista.find((x) => x.id === id);
          if (criado) setAcesso(criado);
        }}
      />
      <AcessoDialog parceiro={acesso} onOpenChange={(v) => !v && setAcesso(null)} />
      <CreditoDialog parceiro={credito} onOpenChange={(v) => !v && setCredito(null)} />
      <CadastroDialog parceiro={cadastro} onOpenChange={(v) => !v && setCadastro(null)} />
    </div>
  );
}

function Metrica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 truncate text-xs uppercase tracking-wider text-muted-foreground">
        {rotulo}
        <DicaIcone texto={dicaCampo("/parceiros", rotulo)} rotulo={rotulo} />
      </dt>
      <dd className="truncate font-medium tabular-nums">{valor}</dd>
    </div>
  );
}
