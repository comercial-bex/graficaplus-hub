import { idsEstornados, situacaoDoEstorno, totalRecebido } from "@/domain/financeiro/pagamentos-validos";
import { hojeBr } from "@/lib/hoje-br";
import { createFileRoute, Link } from "@tanstack/react-router";
import { STATUS, itensDaRecusa, rotuloDe } from "@/domain/os/etapas";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fromFinancialView } from "@/lib/supabase-financial-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Upload, Plus, CheckCircle2, FileDown, PackageMinus, Receipt, MoreHorizontal, CalendarClock, HandCoins, FastForward, RotateCcw, Pencil, Ban } from "lucide-react";
import { Dica } from "@/components/bex/Dica";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { PDFPreviewDialog } from "@/lib/pdf/PDFPreviewDialog";
import { BotaoEnviarPdfAoCliente, ItemDoMenuEnviarPdf, useEnviarPdfAoCliente } from "@/components/whatsapp/botao-enviar-pdf-ao-cliente";
import { gerarESalvarPDF } from "@/lib/pdf/generate";
import { PDFHistoryCard } from "@/lib/pdf/PDFHistoryCard";
import { BaixaEstoqueDialog } from "@/components/baixa-estoque-dialog";
import { HistoricoEstoqueCard } from "@/components/historico-estoque-card";
import { MateriaisPrevistosCard } from "@/components/materiais-previstos-card";
import { motivosDaEstimativa } from "@/domain/os/materiais-da-os";
import { ForcarEtapaDialog } from "@/components/os/forcar-etapa-dialog";
import { TarefasDaOS } from "@/components/os/tarefas-card";
import { ApontamentoDaOS } from "@/components/os/apontamento-card";
import { ApontamentoDeUmToque } from "@/components/os/um-toque";
import { QualidadeDaOS } from "@/components/os/qualidade-card";
import { ItensDaOS } from "@/components/os/itens-da-os";
import { FichaDoTrofeuDaOs } from "@/components/trofeus/ficha-do-trofeu";
import { podeEditarItensDaOS } from "@/domain/os/itens";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { QuemTrouxeAVenda } from "@/components/os/quem-trouxe-a-venda";
import { dicaTela } from "@/lib/dicas";
import { StatusChip } from "@/components/bex/StatusChip";
import { KpiCard } from "@/components/bex/KpiCard";
import { Clock, Package, Factory as FactoryIcon, DollarSign, AlertTriangle } from "lucide-react";
import { mensagemErro } from "@/lib/erros";
import { NovaOsInterna } from "@/components/os/nova-os-interna";
import { NotasFiscaisDaOs } from "@/components/os/notas-fiscais-da-os";
import { FinalizarOsDialog } from "@/components/os/finalizar-os-dialog";
import { EditarOsDialog } from "@/components/os/editar-os-dialog";
import { CancelarOsDialog, registrarMotivoDoCancelamento } from "@/components/os/cancelar-os-dialog";
import { OQueFaltaNaOs } from "@/components/os/trava-com-acao";
import { parteDaOs, type ParteDaOs } from "@/domain/os/acao-da-trava";
import { SaldoEmAberto } from "@/components/os/saldo-em-aberto";
import { invalidarPainelDoCaixa } from "@/lib/invalidar-caixa";
import { nomesDaEquipe } from "@/lib/api/equipe";
import { ReembolsosDaOS } from "@/components/reembolsos/da-os";
import { PRIORIDADE } from "@/domain/os/prioridade";
import { atrasado, formatarData } from "@/domain/os/prazo";
import { passoDoMovimento, rotuloDoMovimento, type MovimentoDaOs } from "@/domain/os/movimentos";
import {
  dinheiro,
  divergencia,
  frasesDoParcial,
  origemDoPrevisto,
  osEmAndamento,
  porcentagem,
  realizados,
  type Campo,
} from "@/domain/os/resultado";
import { formatBRL } from "@/lib/produtos-catalogo";
import { Carregando } from "@/components/bex/Carregando";
import { RelacionadosDaOs } from "@/components/relacionados/relacionados-das-fichas";
import { BotaoBaixar } from "@/components/arquivos/botoes-do-arquivo";
import { nomeSeguro } from "@/domain/portal/envio-de-arquivo";
import { erroDeGravacao } from "@/lib/gravacao";

export const Route = createFileRoute("/_authenticated/os/$id")({
  head: () => ({ meta: [{ title: "OS — BEX PRINT OS" }] }),
  // `ir`: a parte da OS onde a trava se resolve (ver domain/os/acao-da-trava).
  validateSearch: (busca: Record<string, unknown>): { ir?: ParteDaOs } => {
    const ir = parteDaOs(busca.ir);
    return ir ? { ir } : {};
  },
  component: OSDetailPage,
  errorComponent: ({ error }) => <div className="p-6 text-destructive">Erro: {(error as Error).message}</div>,
  notFoundComponent: () => <div className="p-6">OS não encontrada</div>,
});

/**
 * Os status vêm da fonte única, não de uma lista escrita à mão aqui.
 *
 * A lista que morava neste arquivo oferecia "novo" e "em_design" — nenhum dos
 * dois existe no enum `status_os`. Escolher qualquer um e salvar devolvia
 * "invalid input value for enum". Ficou assim porque eram quatro listas para a
 * mesma verdade e nada conferia uma contra a outra.
 */

function OSDetailPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  // canSeePrices/nivelDeVisao: preço de venda (vendedor vê); canSeeFinancials:
  // custo, margem, fatura e a aba Financeiro (só quem tem financeiro.read).
  const { canSeeFinancials, canSeePrices, nivelDeVisao, user, hasPermission } = useAuth();
  const [previewOpen, setPreviewOpen] = useState<null | "cliente" | "producao">(null);
  const [gerandoFatura, setGerandoFatura] = useState(false);
  // Mesma regra da RPC agendar_os_na_maquina: kanban.move OU os.update.
  // Quem não tem nem um nem outro não vê o botão — botão que só dá 42501 é
  // botão morto.
  const podeAgendar = hasPermission("kanban.move") || hasPermission("os.update");
  // Dar baixa no estoque é `estoque.exit` no banco (`baixar_estoque_os`): admin, gestor e o papel estoque. Quem não tem
  // não vê o botão que o banco recusaria (a mesma regra do "Agendar" logo acima).
  const temEstoque = hasPermission("estoque.exit");
  // Quem trabalhou nesta OS também baixa o material dela (23/12/2026). Quem responde é o banco.
  const { data: trabalhouNela } = useQuery({
    queryKey: ["os", id, "pode-baixar-material"],
    enabled: !temEstoque && hasPermission("producao.finish"),
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("pode_baixar_material_da_os", { p_os_id: id });
      if (error) throw error;
      return data === true;
    },
  });
  const podeBaixarEstoque = temEstoque || trabalhouNela === true;
  const podePedirReembolso = hasPermission("reembolsos.request");
  const [agendando, setAgendando] = useState(false);
  const [agendamento, setAgendamento] = useState<ResultadoAgendamento | null>(null);
  // A RPC insere as reservas sem olhar o que já existe: clicar de novo agenda
  // a MESMA peça uma segunda vez, em outro horário, e a máquina aparece com o
  // dobro de horas ocupadas. Quem já tem reserva viva cancela na agenda antes.
  const { data: reservasVivas } = useQuery({
    queryKey: ["os-reservas-vivas", id],
    enabled: podeAgendar,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("maquinas_agenda")
        .select("id", { count: "exact", head: true })
        .eq("os_id", id)
        .in("status", ["agendado", "em_producao"]);
      if (error) throw error;
      return count ?? 0;
    },
  });
  const jaAgendada = (reservasVivas ?? 0) > 0;

  /**
   * Cria as reservas de máquina a partir dos itens da OS.
   *
   * O retorno interessa mais que o sucesso: um item pulado por falta de máquina
   * padrão ou de tempo de produção é um cadastro incompleto que a pessoa pode
   * consertar agora. Por isso o resultado fica na tela, não só no toast — toast
   * some em 4 segundos e leva o motivo junto.
   */
  async function agendarNaMaquina() {
    setAgendando(true);
    try {
      const { data, error } = await (supabase.rpc as any)("agendar_os_na_maquina", { p_os_id: id });
      if (error) throw error;
      const r = (data ?? {}) as ResultadoAgendamento;
      setAgendamento(r);
      const criadas = Number(r.criadas ?? 0);
      const puladas = Array.isArray(r.puladas) ? r.puladas : [];
      if (criadas > 0) {
        toast.success(criadas === 1 ? "1 reserva criada" : `${criadas} reservas criadas`);
        qc.invalidateQueries({ queryKey: ["os", id] });
        qc.invalidateQueries({ queryKey: ["maquinas-agenda"] });
        qc.invalidateQueries({ queryKey: ["os-para-agenda"] });
        qc.invalidateQueries({ queryKey: ["itens-os", id] });
        qc.invalidateQueries({ queryKey: ["os-reservas-vivas", id] });
      } else if (puladas.length === 0) {
        toast.error("Esta OS não tem itens para agendar. Cadastre as peças na aba Itens.");
      } else {
        toast.warning("Nenhuma reserva criada. Veja o motivo de cada peça logo abaixo.");
      }
    } catch (e: unknown) {
      toast.error(mensagemErro(e));
    } finally {
      setAgendando(false);
    }
  }

  async function gerarFatura() {
    setGerandoFatura(true);
    try {
      await gerarESalvarPDF({ tipo: "fatura", referencia_id: id });
      toast.success("Fatura gerada");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Falha ao gerar a fatura");
    } finally {
      setGerandoFatura(false);
    }
  }
  const [baixaOpen, setBaixaOpen] = useState(false);
  const [finalizar, setFinalizar] = useState<null | "pedido" | "concluir">(null);
  const [editarOpen, setEditarOpen] = useState(false);
  const [cancelarOpen, setCancelarOpen] = useState(false);
  const [forcarOpen, setForcarOpen] = useState(false);
  const [refazerOpen, setRefazerOpen] = useState(false);
  // Venda, mostruário, uso interno ou reposição: só a venda tem nota fiscal e pode ser refeita.
  const { data: finalidade = null } = useQuery({
    queryKey: ["os-finalidade", id],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("os_finalidade_v").select("finalidade").eq("id", id).maybeSingle();
      if (error) throw error;
      return (data?.finalidade ?? null) as string | null;
    },
  });

  const { data: os, isLoading } = useQuery({
    queryKey: ["os", id, nivelDeVisao],
    queryFn: async () => {
      // select("*"): a view do nível já traz só as colunas que o nível pode ver
      // (comercial: valor_total sem custo/margem). Nunca pedir coluna nomeada aqui.
      const { data, error } = await fromFinancialView("ordens_servico", nivelDeVisao)
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  // "Enviar PDF ao cliente" (12/11/2026): a via do cliente, com valores, na conversa dele. Um só envio
  // serve ao botão do computador e ao item do menu Mais do celular. Só quem vê preço (o servidor
  // confere a mesma regra).
  const envioDoPdf = useEnviarPdfAoCliente({ tipo: "os", referenciaId: id, numero: os?.numero ?? "" });

  async function updateStatus(novoStatus: string, motivoDoCancelamento?: string) {
    // Concluir não tem volta e avisa o cliente; cancelar tira a OS do quadro. Nenhum dos dois sai num toque só.
    if (novoStatus === "concluido") {
      setFinalizar("concluir");
      return;
    }
    if (novoStatus === "cancelado" && !motivoDoCancelamento) {
      setCancelarOpen(true);
      return;
    }
    // A assinatura real é avancar_os_status(os_id, novo_status) — SEM prefixo
    // p_ e sem justificativa. Esta tela mandava p_os_id/p_novo_status/
    // p_justificativa, e o PostgREST não achava a função: trocar status pela
    // tela da OS falhava sempre. O Kanban chamava certo; este ponto ficou
    // para trás. tests/rpc-assinaturas guarda os dois lados agora.
    const { error } = await (supabase.rpc as any)("avancar_os_status", {
      os_id: id,
      novo_status: novoStatus,
    });
    if (error) {
      const bruto = mensagemErro(error);
      const faltas = itensDaRecusa(bruto);
      if (!faltas) return toast.error(bruto);
      return toast.error(`A OS ainda não vai para ${rotuloDe(novoStatus)}`, {
        description: `Falta: ${faltas.join(" · ")}`,
      });
    }
    // Quem gravou a trilha foi a própria função do banco.
    if (motivoDoCancelamento) await registrarMotivoDoCancelamento(id, motivoDoCancelamento);
    toast.success(novoStatus === "cancelado" ? "OS cancelada" : "Status atualizado");
    qc.invalidateQueries({ queryKey: ["os", id] });
    qc.invalidateQueries({ queryKey: ["os-materiais", id] });
    qc.invalidateQueries({ queryKey: ["historico-estoque", id] });
    qc.invalidateQueries({ queryKey: ["resultado-os", id] });
    qc.invalidateQueries({ queryKey: ["snapshot-os", id] });
    qc.invalidateQueries({ queryKey: ["historico-os", id] });
  }

  // Quem chega de uma trava ("Registrar o pagamento", "Definir o responsável") cai no lugar certo, não no topo.
  const { ir } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [aba, setAba] = useState("resumo");
  const carregada = !!os;
  useEffect(() => {
    if (!ir || !carregada) return;
    if (ir === "editar") {
      setEditarOpen(true);
    } else {
      const ehAba = ir === "itens" || ir === "arquivos" || ir === "financeiro";
      if (ehAba) setAba(ir);
      // Depois do desenho: a aba precisa existir e o diálogo que trouxe a pessoa precisa ter fechado.
      setTimeout(() => {
        document.getElementById(ehAba ? "os-abas" : `os-${ir}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 250);
    }
    void navigate({ search: {}, replace: true });
  }, [ir, carregada, navigate]);

  if (isLoading) return <Carregando tela />;
  if (!os) return <div className="p-6">OS não encontrada</div>;

  // A mesma regra de `editar_os` no banco: o prazo é combinado com o cliente, então quem só produz não muda.
  const podeEditar =
    hasPermission("os.update") &&
    hasPermission("kanban.move") &&
    !["concluido", "faturado", "cancelado"].includes(os.status);
  // Passar por cima das travas é só do admin (`os.status.override`), e OS concluída não volta de etapa.
  const podeForcarEtapa = hasPermission("os.status.override") && !["concluido", "faturado"].includes(os.status);

  return (
    <div className="space-y-6">
      <FinalizarOsDialog
        osId={id}
        numero={os.numero}
        valorTotal={canSeePrices ? Number(os.valor_total ?? 0) : null}
        status={os.status}
        concluir={finalizar === "concluir"}
        aberto={finalizar !== null}
        onFechar={() => setFinalizar(null)}
      />
      {podeEditar && <EditarOsDialog os={os} aberto={editarOpen} onFechar={() => setEditarOpen(false)} />}
      <CancelarOsDialog
        numero={os.numero}
        aberto={cancelarOpen}
        onFechar={() => setCancelarOpen(false)}
        onConfirmar={(motivo) => {
          setCancelarOpen(false);
          void updateStatus("cancelado", motivo);
        }}
      />
      {podeForcarEtapa && (
        <ForcarEtapaDialog
          osId={id}
          numero={os.numero}
          status={os.status}
          aberto={forcarOpen}
          onFechar={() => setForcarOpen(false)}
        />
      )}
      <SectionHeader
        ajuda={dicaTela("/os")}
        breadcrumb={`Ordem de Serviço · #${os.numero}`}
        title={os.titulo}
        description={os.cliente_nome ? `Cliente: ${os.cliente_nome}` : undefined}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {/* No celular o Voltar precisa de 44px de alvo; no desktop fica o ícone de 36px. */}
            <Dica texto="Voltar para as ordens de serviço">
              <Button asChild variant="ghost" size="icon" className="h-11 w-11 md:h-9 md:w-9">
                <Link to="/os" aria-label="Voltar para as ordens de serviço">
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              </Button>
            </Dica>
            <StatusChip label={rotuloDe(os.status)} tone="cyan" />
            {os.fechamento_estimado && (
              <Dica
                texto={`Fechada com estimativa. ${motivosDaEstimativa(os.fechamento_estimativas).join(" ")}`}
              >
                <span>
                  <StatusChip label="Fechada com estimativa" tone="amber" />
                </span>
              </Dica>
            )}
            {/* Status + trocar status ficam sempre visíveis: é a ação principal do detalhe. */}
            <Select value={os.status} onValueChange={updateStatus}>
              <SelectTrigger className="w-full sm:w-56 h-11 md:h-9 text-base md:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {/* O status legado "Produção" duplica "Em produção" (31/10/2026): só aparece para a OS que já está nele. */}
                {STATUS.filter((st) => st.status !== "producao" || st.status === os.status).map((st) => (
                  <SelectItem key={st.status} value={st.status}>
                    {st.rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {/* Finalizar guiado: o que falta, o dinheiro e o aviso ao cliente (24/10/2026). */}
            {!["concluido", "faturado", "cancelado"].includes(os.status) && (
              <Button onClick={() => setFinalizar("pedido")} className="h-11 md:h-9">
                <CheckCircle2 className="h-4 w-4 mr-1" /> Finalizar pedido
              </Button>
            )}
            {podeEditar && (
              <Button variant="outline" onClick={() => setEditarOpen(true)} className="h-11 md:h-9">
                <Pencil className="h-4 w-4 mr-1" /> Editar
              </Button>
            )}
            {/* PDF Cliente é preço de venda: o vendedor precisa gerar. */}
            {canSeePrices && (
              <Button variant="outline" className="hidden md:inline-flex" onClick={() => setPreviewOpen("cliente")}>
                <FileDown className="h-4 w-4 mr-1" /> PDF Cliente
              </Button>
            )}
            {envioDoPdf.estado.visivel && (
              <span className="hidden md:inline-flex">
                <BotaoEnviarPdfAoCliente tipo="os" referenciaId={id} numero={os.numero} variant="outline" />
              </span>
            )}
            {/* Agendar é ação de produção, não de dinheiro: gate por permissão de
                mover produção, do mesmo jeito que a RPC faz no banco. */}
            {/* Só no desktop: a dica abre ao passar o mouse, e o span da Dica faz
                ela abrir mesmo com o botão desabilitado. */}
            {podeAgendar && (
              <Dica
                texto={jaAgendada ? "Esta OS já está na agenda. Cancele as reservas antes de agendar de novo." : null}
                className="hidden md:inline-flex"
              >
                <Button variant="outline" disabled={agendando || jaAgendada} onClick={agendarNaMaquina}>
                  <CalendarClock className="h-4 w-4 mr-1" />
                  {agendando ? "Agendando…" : jaAgendada ? "Já está na agenda" : "Agendar na máquina"}
                </Button>
              </Dica>
            )}
            {podeBaixarEstoque && (
              <Button
                variant="outline"
                className="hidden md:inline-flex"
                disabled={os.estoque_baixado}
                onClick={() => setBaixaOpen(true)}
              >
                <PackageMinus className="h-4 w-4 mr-1" />
                {os.estoque_baixado ? "Estoque baixado" : "Baixar estoque"}
              </Button>
            )}
            {/* O menu "Mais" guarda o que se usa de vez em quando (22/12/2026: eram 10 botões em três linhas). No celular
                entram nele também os botões de cima, com os MESMOS gates. */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="h-11 md:h-9">
                  <MoreHorizontal className="h-4 w-4 mr-1" /> Mais
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {canSeePrices && (
                  <DropdownMenuItem className="py-3 md:hidden" onClick={() => setPreviewOpen("cliente")}>
                    <FileDown className="h-4 w-4 mr-2" /> PDF Cliente
                  </DropdownMenuItem>
                )}
                <ItemDoMenuEnviarPdf envio={envioDoPdf} />
                <DropdownMenuItem className="py-3" onClick={() => setPreviewOpen("producao")}>
                  <FileDown className="h-4 w-4 mr-2" /> PDF Produção
                </DropdownMenuItem>
                {canSeeFinancials && (
                  <DropdownMenuItem className="py-3" disabled={gerandoFatura} onClick={gerarFatura}>
                    <Receipt className="h-4 w-4 mr-2" />
                    {gerandoFatura ? "Gerando…" : "Fatura"}
                  </DropdownMenuItem>
                )}
                {podeAgendar && (
                  <DropdownMenuItem
                    className="py-3 md:hidden"
                    disabled={agendando || jaAgendada}
                    onClick={agendarNaMaquina}
                  >
                    <CalendarClock className="h-4 w-4 mr-2" />
                    {agendando ? "Agendando…" : jaAgendada ? "Já está na agenda" : "Agendar na máquina"}
                  </DropdownMenuItem>
                )}
                {podeBaixarEstoque && (
                  <DropdownMenuItem className="py-3 md:hidden" disabled={os.estoque_baixado} onClick={() => setBaixaOpen(true)}>
                    <PackageMinus className="h-4 w-4 mr-2" />
                    {os.estoque_baixado ? "Estoque baixado" : "Baixar estoque"}
                  </DropdownMenuItem>
                )}
                {finalidade === "venda" && (
                  <DropdownMenuItem className="py-3" onClick={() => setRefazerOpen(true)}>
                    <RotateCcw className="h-4 w-4 mr-2" /> Refazer (reposição)
                  </DropdownMenuItem>
                )}
                {podePedirReembolso && (
                  <DropdownMenuItem className="py-3" asChild>
                    <Link to="/meus-reembolsos" search={{ os: id }}>
                      <HandCoins className="h-4 w-4 mr-2" /> Pedir reembolso
                    </Link>
                  </DropdownMenuItem>
                )}
                {podeForcarEtapa && (
                  <DropdownMenuItem className="py-3" onClick={() => setForcarOpen(true)}>
                    <FastForward className="h-4 w-4 mr-2" /> Forçar etapa
                  </DropdownMenuItem>
                )}
                {podeEditar && (
                  <DropdownMenuItem className="py-3 text-destructive" onClick={() => setCancelarOpen(true)}>
                    <Ban className="h-4 w-4 mr-2" /> Cancelar a OS
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        }
      />

      {refazerOpen && (
        <NovaOsInterna
          refazer={{ id, numero: Number(os.numero), titulo: os.titulo ?? "" }}
          onFechar={() => setRefazerOpen(false)}
        />
      )}

      {/* O toque de quem está na oficina fica no alto, antes de qualquer leitura. */}
      <ApontamentoDeUmToque
        os={os}
        aoBaixarMaterial={podeBaixarEstoque && !os.estoque_baixado ? () => setBaixaOpen(true) : undefined}
      />

      {/* O que falta para ela andar, com o botão de cada coisa (23/12/2026). */}
      <OQueFaltaNaOs os={os} />

      {/* O motivo fica escrito na tela: a dica do chip não abre bem no celular e é pequena para ler. */}
      {os.fechamento_estimado && (
        <div role="status" className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-base text-foreground">
          <p className="font-semibold">Fechada com estimativa</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {motivosDaEstimativa(os.fechamento_estimativas).map((motivo) => (
              <li key={motivo}>{motivo}</li>
            ))}
          </ul>
        </div>
      )}

      {agendamento && (
        <ResultadoDoAgendamento
          resultado={agendamento}
          podeAbrirProdutos={hasPermission("custos.read")}
          aoFechar={() => setAgendamento(null)}
        />
      )}

      {/* Quem ganha a comissão desta OS. Era herdado em silêncio do cliente; agora dá para ver e corrigir. */}
      <div className="rounded-lg border border-border bg-card px-4 py-3">
        <QuemTrouxeAVenda alvo="os" id={id} vendedorId={(os as any).vendedor_id ?? null} invalidar={[["os", id]]} compacto />
      </div>

      {/* Orçamento de origem, cliente, produtos, entrega e o que falta receber (Onda 1 do diagnóstico de 23/11/2026). */}
      <RelacionadosDaOs osId={id} os={os} />

      {/* KPI row */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Prazo"
          // `prazo_entrega` é DATE: `new Date("2026-09-09")` cai em UTC e, no
          // horário de Brasília, exibia 08/09 — um dia a menos do que está no
          // banco. Ver domain/os/prazo.
          value={formatarData(os.prazo_entrega)}
          icon={Clock}
          tone={atrasado(os.prazo_entrega) && os.status !== "concluido" ? "magenta" : "cyan"}
        />
        <KpiCard
          label="Produto"
          value={os.produtos?.nome ?? "—"}
          icon={Package}
          tone="cyan"
        />
        <KpiCard
          label="Máquina"
          value={os.maquinas?.nome ?? "—"}
          icon={FactoryIcon}
          tone="lime"
        />
        {canSeePrices && (
          <KpiCard
            label="Valor total"
            value={formatBRL(Number(os.valor_total ?? 0))}
            icon={DollarSign}
            tone="lime"
          />
        )}
      </div>

      <SaldoEmAberto osId={id} />

      <Tabs value={aba} onValueChange={setAba} id="os-abas" className="scroll-mt-20">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="resumo">Resumo</TabsTrigger>
          <TabsTrigger value="itens">Itens</TabsTrigger>
          <TabsTrigger value="arquivos">Arquivos</TabsTrigger>
          <TabsTrigger value="tarefas">Tarefas</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
          {canSeeFinancials && <TabsTrigger value="financeiro">Financeiro</TabsTrigger>}
        </TabsList>

        <TabsContent value="resumo"><ResumoTab os={os} /></TabsContent>
        <TabsContent value="itens"><ItensDaOS osId={id} canSeeFinancials={canSeeFinancials} canSeePrices={canSeePrices} nivelDeVisao={nivelDeVisao} podeEditarItens={podeEditarItensDaOS(hasPermission)} /><div className="mt-4"><FichaDoTrofeuDaOs osId={id} /></div></TabsContent>
        <TabsContent value="arquivos"><ArquivosTab osId={id} userId={user?.id} /></TabsContent>
        <TabsContent value="tarefas"><TarefasTab osId={id} userId={user?.id} /></TabsContent>
        <TabsContent value="historico"><HistoricoTab osId={id} /></TabsContent>
        {canSeeFinancials && <TabsContent value="financeiro"><FinanceiroTab osId={id} userId={user?.id} os={os} ehVenda={finalidade === "venda"} /></TabsContent>}
      </Tabs>

      <PDFHistoryCard tipo="os" referencia_id={id} />

      {/* Antes dos materiais: é a lista que decide se a OS pode fechar. */}
      <div id="os-tarefas" className="scroll-mt-20"><TarefasDaOS osId={id} /></div>

      {/* Depois das tarefas: é o tempo de máquina que vira custo real. */}
      <div id="os-producao" className="scroll-mt-20"><ApontamentoDaOS osId={id} /></div>

      {/* Depois da produção: é a conferência que libera o fechamento. */}
      <div id="os-qualidade" className="scroll-mt-20"><QualidadeDaOS osId={id} /></div>

      <MateriaisPrevistosCard osId={id} encerrada={["concluido", "faturado", "cancelado"].includes(os.status)} />

      <HistoricoEstoqueCard osId={id} encerrada={["concluido", "faturado", "cancelado"].includes(os.status)} />

      <PDFPreviewDialog
        open={previewOpen !== null}
        onOpenChange={(o) => !o && setPreviewOpen(null)}
        tipo="os"
        referencia_id={id}
        mostrarValores={previewOpen !== "producao"}
      />

      <BaixaEstoqueDialog
        open={baixaOpen}
        onOpenChange={setBaixaOpen}
        osId={id}
        userId={user?.id ?? null}
        semVerCusto={!temEstoque}
        onDone={() => {
          qc.invalidateQueries({ queryKey: ["os", id] });
          qc.invalidateQueries({ queryKey: ["historico-estoque", id] });
          qc.invalidateQueries({ queryKey: ["os-materiais", id] });
          qc.invalidateQueries({ queryKey: ["resultado-os", id] });
        }}
      />
    </div>
  );
}

type ReservaCriada = {
  id: string;
  maquina: string | null;
  item: string;
  inicio: string;
  minutos: number;
  /** Item maior que um dia vem em partes de até 4 h: "parte 2 de 4". */
  parte?: number;
  partes?: number;
};
type ItemPulado = { item: string; motivo: string };
type ResultadoAgendamento = {
  os?: number | string;
  criadas?: number;
  reservas?: ReservaCriada[];
  puladas?: ItemPulado[];
};

/**
 * Cada motivo de pulo vira um caminho clicável — o motivo só serve se levar à
 * tela onde ele se resolve. "Produto sem máquina padrão" e "sem tempo de
 * produção" são cadastro de produto; "sem horário livre" é agenda cheia.
 *
 * `precisaCustosRead`: /produtos exige custos.read. O designer tem os.update
 * (e portanto agenda), mas não abre /produtos — nesse caso mostramos o que
 * falta sem oferecer um link que devolveria "sem acesso".
 */
function comoResolver(motivo: string): { texto: string; para: string; precisaCustosRead: boolean } | null {
  if (/m[áa]quina padr[ãa]o/i.test(motivo))
    return { texto: "Definir a máquina padrão do produto", para: "/produtos", precisaCustosRead: true };
  if (/tempo de produ[çc][ãa]o/i.test(motivo))
    return { texto: "Informar o tempo de produção do produto", para: "/produtos", precisaCustosRead: true };
  if (/hor[áa]rio livre/i.test(motivo))
    return { texto: "Ver a agenda das máquinas", para: "/maquinas-agenda", precisaCustosRead: false };
  return null;
}

function quandoComeca(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * O que saiu do agendamento, na tela e não só no toast.
 *
 * O toast some em segundos e leva junto a única informação acionável: qual
 * peça não entrou e por quê. Quem está no balcão precisa ler isso com calma e
 * clicar para consertar o cadastro.
 */
function ResultadoDoAgendamento({
  resultado,
  podeAbrirProdutos,
  aoFechar,
}: {
  resultado: ResultadoAgendamento;
  podeAbrirProdutos: boolean;
  aoFechar: () => void;
}) {
  const reservas = Array.isArray(resultado.reservas) ? resultado.reservas : [];
  const puladas = Array.isArray(resultado.puladas) ? resultado.puladas : [];
  const criadas = Number(resultado.criadas ?? 0);

  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <CalendarClock className="h-4 w-4 text-[color:var(--bex-cyan)]" />
          {criadas > 0
            ? criadas === 1
              ? "1 reserva criada na agenda das máquinas"
              : `${criadas} reservas criadas na agenda das máquinas`
            : "Nenhuma reserva foi criada"}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 md:h-8 shrink-0 text-xs"
          onClick={aoFechar}
        >
          Fechar
        </Button>
      </div>

      {reservas.length > 0 && (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {reservas.map((r) => (
            <li key={r.id}>
              <span className="text-foreground">{r.item}</span>
              {r.partes && r.partes > 1 ? ` (parte ${r.parte} de ${r.partes})` : ""} · {r.maquina ?? "máquina"} ·{" "}
              {quandoComeca(r.inicio)} · {r.minutos} min
            </li>
          ))}
        </ul>
      )}

      {/* Peça sem cadastro completo não entra na agenda em silêncio: aparece
          aqui com o motivo e o caminho para resolver. */}
      {puladas.length > 0 && (
        <div className="space-y-2 rounded border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[color:var(--bex-amber)]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {puladas.length === 1
              ? "1 peça ficou de fora da agenda"
              : `${puladas.length} peças ficaram de fora da agenda`}
          </div>
          <ul className="space-y-2 text-xs">
            {puladas.map((p, i) => {
              const saida = comoResolver(p.motivo);
              const podeIr = saida && (!saida.precisaCustosRead || podeAbrirProdutos);
              return (
                <li key={`${p.item}-${i}`} className="space-y-0.5">
                  <div>
                    <span className="font-medium">{p.item}</span>
                    <span className="text-muted-foreground"> — {p.motivo}</span>
                  </div>
                  {podeIr && saida ? (
                    <Link
                      to={saida.para}
                      className="inline-flex min-h-[44px] items-center text-[color:var(--bex-cyan)] underline underline-offset-2 md:min-h-0"
                    >
                      {saida.texto}
                    </Link>
                  ) : (
                    saida && (
                      <div className="text-muted-foreground">
                        Peça ao gestor: {saida.texto.toLowerCase()}.
                      </div>
                    )
                  )}
                </li>
              );
            })}
          </ul>
          {/* Agendamento parcial é beco sem saída se ninguém avisar: o botão
              trava enquanto a OS tiver reserva viva (senão a peça já agendada
              entraria duas vezes), então corrigir o cadastro não basta — tem
              de cancelar o que entrou e agendar de novo. */}
          {criadas > 0 && (
            <p className="text-xs text-muted-foreground">
              Depois de corrigir o cadastro, cancele na{" "}
              <Link
                to="/maquinas-agenda"
                className="text-[color:var(--bex-cyan)] underline underline-offset-2"
              >
                agenda das máquinas
              </Link>{" "}
              {criadas === 1 ? "a reserva" : `as ${criadas} reservas`} desta OS e agende de novo —
              o botão só libera com a OS fora da agenda, para não reservar a mesma peça duas vezes.
            </p>
          )}
        </div>
      )}

      {criadas === 0 && puladas.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Esta OS não tem itens. Cadastre as peças na aba <strong>Itens</strong> e agende de novo.
        </p>
      )}
    </div>
  );
}

function ResumoTab({ os }: { os: any }) {
  return (
    <Card>
      <CardContent className="p-6 grid md:grid-cols-2 gap-6">
        <div>
          <Label className="text-xs text-muted-foreground">Briefing</Label>
          <p className="mt-1 whitespace-pre-wrap text-sm">
            {os.briefing || <span className="text-muted-foreground">—</span>}
          </p>
        </div>
        <div className="space-y-3 text-sm">
          <div>
            <span className="text-muted-foreground">Prazo:</span> {formatarData(os.prazo_entrega)}
          </div>
          <div>
            <span className="text-muted-foreground">Prioridade:</span> {PRIORIDADE[os.prioridade] ?? "—"}
          </div>
          <div>
            <span className="text-muted-foreground">Criada em:</span>{" "}
            {new Date(os.created_at).toLocaleString("pt-BR")}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * O tipo do arquivo em palavras (14/11/2026): "arte" e "producao" eram a mesma
 * palavra para quem enviava. Mockup é o que o cliente vê e aprova; arquivo de
 * impressão é o que vai para a máquina.
 */
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const TIPOS_DE_ARQUIVO: [string, string][] = [
  ["arte", "Mockup / arte (o cliente aprova)"],
  ["producao", "Arquivo de impressão (vai para a máquina)"],
  ["referencia", "Referência"],
  ["briefing", "Briefing"],
  ["orcamento", "Orçamento"],
  ["comprovante", "Comprovante"],
  ["outro", "Outro"],
];

function ArquivosTab({ osId, userId }: { osId: string; userId?: string }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [substituir, setSubstituir] = useState<any | null>(null);
  const [aprovar, setAprovar] = useState<any | null>(null);
  const [uploadMeta, setUploadMeta] = useState({ tipo: "arte", tarefa_id: "sem-tarefa", conversa_id: "", observacao: "" });
  const [aprovacao, setAprovacao] = useState({ canal: "sistema", cliente_contato_id: "sem-contato", observacao: "" });

  const { data: arquivos = [] } = useQuery({
    queryKey: ["arquivos-os", osId],
    queryFn: async () => {
      const { data } = await supabase
        .from("arquivos")
        .select("*")
        .eq("os_id", osId)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: tarefas = [] } = useQuery({
    queryKey: ["tarefas-os", osId, "arquivos"],
    queryFn: async () => (await supabase.from("os_tarefas").select("id,titulo").eq("os_id", osId).order("created_at")).data ?? [],
  });

  const { data: contatos = [] } = useQuery({
    queryKey: ["contatos-os", osId],
    queryFn: async () => {
      const { data: osData } = await fromFinancialView("ordens_servico", false).select("cliente_id").eq("id", osId).single();
      if (!osData?.cliente_id) return [];
      return (await supabase.from("cliente_contatos").select("id,nome").eq("cliente_id", osData.cliente_id).order("principal", { ascending: false })).data ?? [];
    },
  });

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const baseNome = substituir?.nome ?? file.name;
      // nomeSeguro: acento e símbolo no nome ("Fachada São José.pdf") faziam o
      // Storage recusar com "Invalid key" (14/11/2026).
      const path = `${osId}/${Date.now()}_${nomeSeguro(file.name)}`;
      const { error: upErr } = await supabase.storage.from("arquivos-clientes").upload(path, file);
      if (upErr) throw upErr;
      const versao = arquivos.filter((a: any) => a.nome === file.name).length + 1;
      // O tipo escolhido no formulário era recolhido e NÃO gravado: tudo virava
      // "outro" (14/11/2026). "producao" é o arquivo de impressão: já nasce final.
      const { data: novo, error } = await (supabase as any).from("arquivos").insert({
        os_id: osId,
        nome: file.name,
        caminho: path,
        mime_type: file.type,
        tamanho_bytes: file.size,
        enviado_por: userId,
        versao,
        tipo: uploadMeta.tipo,
        observacao: uploadMeta.observacao.trim() || null,
      }).select("id").single();
      if (error) throw error;
      if (uploadMeta.tipo === "producao" && novo?.id) {
        const { data: marcado } = await (supabase as any)
          .from("arquivos")
          .update({ final_producao: true })
          .eq("id", novo.id)
          .select("id");
        if (!marcado || marcado.length === 0) {
          toast.warning("Arquivo enviado, mas o seu perfil não pode marcá-lo como arquivo de impressão. Peça a quem pode.");
        }
      }

      if (substituir && novo?.id) {
        const subErr = erroDeGravacao(await (supabase as any).from("arquivos").update({
          status: "substituido" as any,
          substituido_por: novo.id,
          ativo: false,
          observacao: substituir.observacao ?? "Substituído por nova versão",
        }).eq("id", substituir.id).select("id"));
        if (subErr) throw subErr;
      }

      await supabase.from("logs_auditoria").insert({
        entidade: "arquivos",
        entidade_id: novo?.id,
        acao: substituir ? "nova_versao" : "upload",
        detalhes: { os_id: osId, nome: baseNome, versao, substituido_id: substituir?.id ?? null },
        usuario_id: userId,
      });

      toast.success(substituir ? "Nova versão enviada e versão anterior substituída" : "Arquivo enviado");
      setSubstituir(null);
      qc.invalidateQueries({ queryKey: ["arquivos-os", osId] });
      void qc.invalidateQueries({ queryKey: ["kanban-bloqueios"] });
    } catch (err: any) {
      toast.error(mensagemErro(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function marcarInativo(id: string) {
    const error = erroDeGravacao(await (supabase as any).from("arquivos").update({ status: "inativo", ativo: false }).eq("id", id).select("id"));
    if (error) return toast.error(mensagemErro(error));
    qc.invalidateQueries({ queryKey: ["arquivos-os", osId] });
    void qc.invalidateQueries({ queryKey: ["kanban-bloqueios"] });
    toast.success("Arquivo marcado como inativo");
  }

  /**
   * Registrar o que o cliente respondeu — pelo telefone, pelo WhatsApp ou no
   * balcão.
   *
   * A versão anterior fazia um INSERT direto em `aprovacoes` com
   * `aprovado: true` fixo, e parava aí. Três consequências:
   *
   *  1. não havia como registrar "o cliente pediu ajuste": só existia o sim;
   *  2. a OS continuava em "aguardando aprovação de arte", porque nada mexia
   *     no status — ao contrário do link, que move;
   *  3. e o inverso também: quando o cliente aprovava PELO LINK, a gravação ia
   *     para `arquivo_aprovacoes`, mas `os_bloqueios_para` só lia `aprovacoes`.
   *     A OS ia para "arte aprovada" e a produção seguia barrada com "Arte
   *     ainda não aprovada" até alguém registrar a MESMA aprovação de novo,
   *     aqui, na mão.
   *
   * Agora é uma RPC só, que escreve nas duas tabelas, muda o status do arquivo
   * e avança a OS — o mesmo que o link faz.
   */
  async function registrarAprovacao(decisao: "aprovado" | "ajuste") {
    if (!aprovar) return;
    const { error } = await (supabase as any).rpc("registrar_aprovacao_interna", {
      p_os_id: osId,
      p_arquivo_id: aprovar.id,
      p_decisao: decisao,
      p_canal: aprovacao.canal,
      p_cliente_contato_id:
        aprovacao.cliente_contato_id === "sem-contato" ? null : aprovacao.cliente_contato_id,
      p_observacao: aprovacao.observacao || null,
    });
    if (error) return toast.error(mensagemErro(error));

    setAprovar(null);
    setAprovacao({ canal: "sistema", cliente_contato_id: "sem-contato", observacao: "" });
    qc.invalidateQueries({ queryKey: ["arquivos-os", osId] });
    void qc.invalidateQueries({ queryKey: ["kanban-bloqueios"] });
    qc.invalidateQueries({ queryKey: ["os", osId] });
    toast.success(
      decisao === "aprovado"
        ? "Arte aprovada. A OS avançou e a produção está liberada."
        : "Ajuste registrado. A arte voltou para o design.",
    );
  }

  // "Baixar" abria uma aba no bucket fixo e, se falhasse, não dizia nada:
  // agora é o BotaoBaixar (baixa com o nome legível, do bucket da linha).

  /** A marcação é conferida: a política de UPDATE barra em silêncio (0 linhas, sem erro). */
  async function marcarFinal(id: string) {
    const { data, error } = await (supabase as any)
      .from("arquivos")
      .update({ final_producao: true })
      .eq("id", id)
      .select("id");
    if (error) return toast.error(mensagemErro(error));
    if (!data || data.length === 0) {
      return toast.error("Seu perfil não pode marcar o arquivo como final. Peça a quem pode.");
    }
    qc.invalidateQueries({ queryKey: ["arquivos-os", osId] });
    void qc.invalidateQueries({ queryKey: ["kanban-bloqueios"] });
    toast.success("Arquivo marcado como final de produção: é o que vai para a máquina.");
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-[160px_1fr_1fr_2fr_auto] md:items-end">
          <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
          <div className="space-y-2">
            <Label htmlFor="os-7-tipo">Tipo</Label>
            <Select value={uploadMeta.tipo} onValueChange={(tipo) => setUploadMeta({ ...uploadMeta, tipo })}>
              <SelectTrigger id="os-7-tipo"><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIPOS_DE_ARQUIVO.map(([t, rotulo]) => <SelectItem key={t} value={t}>{rotulo}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="os-6-tarefa">Tarefa</Label>
            <Select value={uploadMeta.tarefa_id} onValueChange={(tarefa_id) => setUploadMeta({ ...uploadMeta, tarefa_id })}>
              <SelectTrigger id="os-6-tarefa"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="sem-tarefa">Sem tarefa</SelectItem>
                {tarefas.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.titulo}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2"><Label htmlFor="os-5-conversa-id">Conversa ID</Label><Input id="os-5-conversa-id" value={uploadMeta.conversa_id} onChange={(e) => setUploadMeta({ ...uploadMeta, conversa_id: e.target.value })} placeholder="Opcional" /></div>
          <div className="space-y-2"><Label htmlFor="os-4-observacao">Observação</Label><Input id="os-4-observacao" value={uploadMeta.observacao} onChange={(e) => setUploadMeta({ ...uploadMeta, observacao: e.target.value })} placeholder="Contexto do arquivo" /></div>
          <Button onClick={() => { setSubstituir(null); fileRef.current?.click(); }} disabled={uploading}>
            <Upload className="h-4 w-4 mr-2" /> {uploading ? "Enviando..." : "Enviar arquivo"}
          </Button>
        </div>

        {substituir && <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Subindo nova versão de <strong>{substituir.nome}</strong>. A versão v{substituir.versao} será marcada como substituída, sem exclusão do arquivo antigo.</div>}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Versão</TableHead>
              <TableHead>Tamanho</TableHead>
              <TableHead>Aprovação</TableHead>
              <TableHead>Para quê</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {arquivos.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Sem arquivos
                </TableCell>
              </TableRow>
            )}
            {arquivos.map((a: any) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">{a.nome}</TableCell>
                <TableCell>v{a.versao}</TableCell>
                <TableCell>{((a.tamanho_bytes ?? 0) / 1024).toFixed(1)} KB</TableCell>
                <TableCell>
                  {a.status === "aprovado" ? (
                    <Badge variant="outline">Aprovada</Badge>
                  ) : a.status === "rejeitado" ? (
                    <Badge variant="destructive">Ajuste pedido</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {a.final_producao ? (
                    <Badge>Impressão</Badge>
                  ) : a.tipo === "arte" || a.tipo === "referencia" ? (
                    <Badge variant="outline">Mockup</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Anexo</span>
                  )}
                </TableCell>
                <TableCell className="text-right space-x-1">
                  <BotaoBaixar arquivo={a} variante="ghost" />
                  {/* O diálogo de aprovação existia inteiro e NINGUÉM abria: não
                      havia uma única chamada de setAprovar com um arquivo. Sem
                      esta porta, a única aprovação possível era a do link, e a
                      produção ficava barrada quando o cliente aceitava por
                      telefone. */}
                  {a.tipo === "arte" && a.status !== "aprovado" && (
                    <Button size="sm" variant="outline" onClick={() => setAprovar(a)}>
                      Registrar resposta
                    </Button>
                  )}
                  {!a.final_producao && (
                    // Era só o ícone, e o que ele fazia estava no title.
                    <Button size="sm" variant="ghost" onClick={() => marcarFinal(a.id)}>
                      <CheckCircle2 className="h-4 w-4 mr-1" />
                      Marcar como final
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={!!aprovar} onOpenChange={(open) => !open && setAprovar(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>O que o cliente respondeu?</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">Arquivo: <strong>{aprovar?.nome}</strong> v{aprovar?.versao}</div>
            <div className="space-y-2">
              <Label htmlFor="os-3-canal">Canal</Label>
              <Select value={aprovacao.canal} onValueChange={(canal) => setAprovacao({ ...aprovacao, canal })}>
                <SelectTrigger id="os-3-canal"><SelectValue /></SelectTrigger>
                <SelectContent>{['sistema','whatsapp','email','presencial','telefone'].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="os-2-cliente-contato">Cliente/contato</Label>
              <Select value={aprovacao.cliente_contato_id} onValueChange={(cliente_contato_id) => setAprovacao({ ...aprovacao, cliente_contato_id })}>
                <SelectTrigger id="os-2-cliente-contato"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sem-contato">Sem contato específico</SelectItem>
                  {contatos.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="os-1-observacao">Observação</Label>
              <Textarea id="os-1-observacao"
                value={aprovacao.observacao}
                onChange={(e) => setAprovacao({ ...aprovacao, observacao: e.target.value })}
                placeholder="Para um ajuste, diga o que mudar — sem isso o designer não sabe o que corrigir."
              />
            </div>
          </div>
          {/* Dois botões, porque são dois fatos diferentes. Um botão só com
              "aprovado" fixo obrigava a mentir quando o cliente pedia ajuste. */}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              className="h-11 md:h-10"
              onClick={() => registrarAprovacao("ajuste")}
            >
              Pediu ajuste
            </Button>
            <Button className="h-11 md:h-10" onClick={() => registrarAprovacao("aprovado")}>
              Aprovou
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function TarefasTab({ osId, userId }: { osId: string; userId?: string }) {
  const qc = useQueryClient();
  const [titulo, setTitulo] = useState("");
  const { data: tarefas = [] } = useQuery({
    queryKey: ["tarefas-os", osId],
    queryFn: async () => {
      const { data } = await supabase
        .from("os_tarefas")
        .select("*")
        .eq("os_id", osId)
        .order("created_at");
      return data ?? [];
    },
  });
  async function add() {
    if (!titulo) return;
    // obrigatoria=false: tarefas de checklist rápido não devem bloquear o
    // fechamento da OS (fechar_os barra apenas tarefas obrigatórias pendentes).
    const { error } = await supabase
      .from("os_tarefas")
      .insert({ os_id: osId, titulo, created_by: userId, obrigatoria: false });
    if (error) return toast.error(mensagemErro(error));
    setTitulo("");
    qc.invalidateQueries({ queryKey: ["tarefas-os", osId] });
  }
  async function toggle(t: any) {
    const concluida = t.status === "concluida";
    const error = erroDeGravacao(await supabase
      .from("os_tarefas")
      .update({
        status: concluida ? "pendente" : "concluida",
        fim_real: concluida ? null : new Date().toISOString(),
        completed_by: concluida ? null : userId,
      })
      .eq("id", t.id)
      .select("id"));
    if (error) return toast.error(mensagemErro(error));
    qc.invalidateQueries({ queryKey: ["tarefas-os", osId] });
  }
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex gap-2">
          <Input
            placeholder="Nova tarefa..."
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <Button onClick={add}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="space-y-1">
          {tarefas.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Sem tarefas</p>
          )}
          {tarefas.map((t: any) => (
            <div key={t.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/50">
              <input type="checkbox" checked={t.status === "concluida"} onChange={() => toggle(t)} />
              <span className={t.status === "concluida" ? "line-through text-muted-foreground" : ""}>
                {t.titulo}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Quem mexeu na OS e quando. Lia `logs_auditoria`, que só recebe o que passa
 * pelo quadro — e as 8 OS diziam "Sem histórico". `os_status_historico` grava
 * toda troca de etapa (conversão, quadro, painel, ficha, fechamento) com quem
 * e quando: é o registro que o dono pediu à vista (13/10/2026).
 */
function HistoricoTab({ osId }: { osId: string }) {
  const { data, isError, error, isPending } = useQuery({
    queryKey: ["historico-os", osId],
    queryFn: async () => {
      const { data: movimentos, error: erroMov } = await supabase
        .from("os_status_historico")
        .select("id, os_id, status_anterior, status_novo, mudou_em, mudou_por")
        .eq("os_id", osId)
        .order("mudou_em", { ascending: false });
      if (erroMov) throw erroMov;
      // nomes_da_equipe, não `usuarios`: a tabela só mostra a própria linha a
      // quem não é admin nem gestor, e o histórico dizia "por Equipe".
      return {
        movimentos: (movimentos ?? []) as (MovimentoDaOs & { id: string })[],
        nomes: await nomesDaEquipe((movimentos ?? []).map((m) => m.mudou_por)),
      };
    },
  });
  return (
    <Card>
      <CardContent className="p-4">
        {isPending ? (
          <p className="text-sm text-muted-foreground text-center py-4">Carregando o histórico...</p>
        ) : isError ? (
          <p role="alert" className="text-sm text-destructive text-center py-4">
            Não foi possível ler o histórico: {mensagemErro(error)}
          </p>
        ) : data.movimentos.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Sem mudança de etapa registrada</p>
        ) : (
          <ol className="space-y-2">
            {data.movimentos.map((m) => (
              <li key={m.id} className="text-sm border-l-2 border-primary pl-3 py-1">
                <div className="font-medium">{passoDoMovimento(m)}</div>
                <div className="text-xs text-muted-foreground">por {rotuloDoMovimento(m, data.nomes)}</div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function FinanceiroTab({ osId, userId, os, ehVenda }: { osId: string; userId?: string; os: any; ehVenda: boolean }) {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  // A aba abre para quem vê o financeiro; lançar pagamento pede
  // pagamentos.create e marcar pago pede pagamentos.confirm — as mesmas chaves
  // que o banco cobra. Ver não é lançar.
  const podeLancar = hasPermission("pagamentos.create");
  const podeDarBaixa = hasPermission("pagamentos.confirm");
  const [pag, setPag] = useState({ valor: "", data_vencimento: "", forma_pagamento: "" });
  const [custo, setCusto] = useState({ descricao: "", valor: "", categoria: "" });

  const { data: pagamentos = [] } = useQuery({
    queryKey: ["pag-os", osId],
    queryFn: async () =>
      (await supabase.from("pagamentos").select("*").eq("os_id", osId).order("data_vencimento"))
        .data ?? [],
  });
  const { data: custos = [] } = useQuery({
    queryKey: ["custos-os", osId],
    queryFn: async () =>
      (
        await supabase
          .from("custos_operacionais_os")
          .select("*")
          .eq("os_id", osId)
          .order("data", { ascending: false })
      ).data ?? [],
  });
  const { data: resultado } = useQuery({
    queryKey: ["resultado-os", osId],
    queryFn: async () => (await (supabase as any).from("vw_resultado_os").select("*").eq("os_id", osId).maybeSingle()).data as any,
  });
  const { data: snapshot } = useQuery({
    queryKey: ["snapshot-os", osId],
    queryFn: async () => (await (supabase as any).from("os_resultado_snapshots").select("*").eq("os_id", osId).order("created_at", { ascending: false }).limit(1).maybeSingle()).data as any,
  });


  async function addPag() {
    if (!pag.valor) return toast.error("Valor obrigatório");
    const { error } = await supabase.from("pagamentos").insert({
      os_id: osId,
      valor: parseFloat(pag.valor),
      data_vencimento: pag.data_vencimento || null,
      forma_pagamento: pag.forma_pagamento || null,
      registrado_por: userId,
    });
    if (error) return toast.error(mensagemErro(error));
    setPag({ valor: "", data_vencimento: "", forma_pagamento: "" });
    qc.invalidateQueries({ queryKey: ["pag-os", osId] });
    void qc.invalidateQueries({ queryKey: ["kanban-bloqueios"] });
  }

  // Lançar custo: o banco aceita de quem vê o financeiro (a mesma porta desta
  // aba), em nome próprio e só estas colunas (migração 20261007233000). Campo
  // novo aqui precisa entrar no GRANT INSERT; alterar ou apagar lançamento
  // não existe pela API.
  async function addCusto() {
    if (!custo.descricao || !custo.valor || !custo.categoria)
      return toast.error("Descrição, categoria e valor obrigatórios");
    const { error } = await supabase.from("custos_operacionais_os").insert({
      os_id: osId,
      origem: custo.descricao,
      categoria: custo.categoria,
      quantidade: 1,
      valor_unitario: parseFloat(custo.valor),
      usuario_id: userId,
    });
    if (error) return toast.error(mensagemErro(error));
    setCusto({ descricao: "", valor: "", categoria: "" });
    qc.invalidateQueries({ queryKey: ["custos-os", osId] });
    qc.invalidateQueries({ queryKey: ["resultado-os", osId] });
  }

  async function marcarPago(id: string) {
    const { error } = await (supabase.rpc as any)("confirmar_pagamento_registrado", {
      p_pagamento_id: id,
      p_data: hojeBr(),
      p_referencia_externa: null,
    });
    if (error) return toast.error(mensagemErro(error));
    qc.invalidateQueries({ queryKey: ["pag-os", osId] });
    void qc.invalidateQueries({ queryKey: ["kanban-bloqueios"] });
    invalidarPainelDoCaixa(qc);
  }

  const recebido = totalRecebido(pagamentos as any[]);
  const estornados = idsEstornados(pagamentos as any[]);
  const totalCustos = custos.reduce((s: number, c: any) => s + Number(c.total), 0);
  // OS em produção com só parte do custo previsto lançado: o realizado é um
  // pedaço, não o resultado (ver custoParcial em domain/os/resultado).
  const real = realizados(resultado, { osEmAndamento: osEmAndamento(os?.status) });
  const frasesParcial = real.parcial ? frasesDoParcial(real.parcial) : null;

  return (
    <div className="space-y-4">
      {ehVenda && <NotasFiscaisDaOs osId={osId} valorDaOs={Number(os?.valor_total ?? 0)} />}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center justify-between">
            <span>Resultado real da OS</span>
            {snapshot && (
              <span className="text-xs font-mono text-muted-foreground">
                Snapshot: {new Date(snapshot.created_at).toLocaleString("pt-BR")}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {resultado ? (
            <>
              {/* Aviso antes dos números, não depois: enquanto não houver custo
                  lançado, metade deste quadro é previsão e a outra metade não
                  existe. Antes desta correção a tela preenchia a metade que não
                  existe com 100% de margem. */}
              {!real.custoLancado && (
                <div className="mb-3 flex items-start gap-2 rounded border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 px-3 py-2 text-xs text-[color:var(--bex-amber)]">
                  <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                  <span>
                    Nenhum custo foi lançado nesta OS, então lucro e margem realizados não podem
                    ser calculados. Registre a baixa de material ou finalize um apontamento de
                    máquina.
                  </span>
                </div>
              )}
              {frasesParcial && (
                <div
                  role="note"
                  className="mb-3 flex items-start gap-2 rounded border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 px-3 py-2 text-xs text-[color:var(--bex-amber)]"
                >
                  <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
                  <span>{frasesParcial.aviso}</span>
                </div>
              )}
              <div className="grid md:grid-cols-3 gap-3 text-sm">
                <CelulaResultado rotulo="Receita líquida" campo={dinheiro(resultado.receita_liquida)} />
                <CelulaResultado
                  rotulo="Custo previsto"
                  campo={dinheiro(resultado.custo_previsto)}
                  nota={origemDoPrevisto(resultado.custo_previsto_origem)}
                />
                <CelulaResultado rotulo="Custo realizado" campo={real.custo} nota={frasesParcial?.realizado} />
                <CelulaResultado rotulo="Lucro previsto" campo={dinheiro(resultado.lucro_previsto)} />
                <CelulaResultado rotulo="Lucro realizado" campo={real.lucro} nota={frasesParcial?.realizado} />
                <CelulaResultado rotulo="Margem prevista" campo={porcentagem(resultado.margem_prevista)} />
                <CelulaResultado rotulo="Margem realizada" campo={real.margem} nota={frasesParcial?.realizado} />
                <CelulaResultado rotulo="Divergência custo" campo={divergencia(resultado)} nota={frasesParcial?.divergencia} />
                <div className="rounded border p-3">
                  <div className="text-muted-foreground">Status</div>
                  <div className="font-semibold">
                    {resultado.atraso ? "Com atraso" : "No prazo"} · {resultado.status_financeiro ?? "—"}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">O resultado será calculado quando houver custos operacionais e pagamentos registrados. Valor atual da OS: {reais(Number(os.valor_total ?? 0))}.</p>
          )}
        </CardContent>
      </Card>


      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Pagamentos — Recebido {reais(recebido)}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
          {podeLancar ? (
            <div className="grid grid-cols-4 gap-2">
              <Input
                placeholder="Valor"
                type="number"
                step="0.01"
                value={pag.valor}
                onChange={(e) => setPag({ ...pag, valor: e.target.value })}
              />
              <Input
                type="date"
                value={pag.data_vencimento}
                onChange={(e) => setPag({ ...pag, data_vencimento: e.target.value })}
              />
              <Input
                placeholder="Forma"
                value={pag.forma_pagamento}
                onChange={(e) => setPag({ ...pag, forma_pagamento: e.target.value })}
              />
              <Button onClick={addPag}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            !podeDarBaixa && (
              <p className="text-sm text-muted-foreground">Lançar e dar baixa é com o financeiro.</p>
            )
          )}
          <div className="space-y-1">
            {pagamentos.map((p: any) => (
              <div
                key={p.id}
                className="flex items-center justify-between text-sm border rounded p-2"
              >
                <div>
                  {reais(Number(p.valor))}{" "}
                  <span className="text-muted-foreground">— venc. {p.data_vencimento ? p.data_vencimento.slice(0, 10).split("-").reverse().join("/") : "—"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={p.status === "pago" && !estornados.has(p.id) ? "default" : "outline"}>
                    {situacaoDoEstorno(p, estornados) === "linha_de_estorno"
                      ? "estorno"
                      : estornados.has(p.id)
                        ? "estornado"
                        : p.status}
                  </Badge>
                  {p.status !== "pago" && !situacaoDoEstorno(p, estornados) && podeDarBaixa && (
                    <Button size="sm" variant="ghost" onClick={() => marcarPago(p.id)}>
                      Marcar pago
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
            </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Custos reais — Total {reais(totalCustos)}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
          <div className="grid grid-cols-4 gap-2">
            <Input
              placeholder="Descrição"
              value={custo.descricao}
              onChange={(e) => setCusto({ ...custo, descricao: e.target.value })}
            />
            <Select
              value={custo.categoria}
              onValueChange={(v) => setCusto({ ...custo, categoria: v })}
            >
              <SelectTrigger aria-label="Categoria">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                {["material", "mao_obra", "maquina", "terceiros", "acabamento", "logistica", "retrabalho", "taxa", "comissao"].map(
                  (cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
            <Input
              placeholder="Valor"
              type="number"
              step="0.01"
              value={custo.valor}
              onChange={(e) => setCusto({ ...custo, valor: e.target.value })}
            />
            <Button onClick={addCusto}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-1">
            {custos.map((c: any) => (
              <div
                key={c.id}
                className="flex items-center justify-between text-sm border rounded p-2"
              >
                <div>
                  {c.origem}{" "}
                  {c.categoria && <span className="text-muted-foreground">({c.categoria})</span>}
                </div>
                <div>{reais(Number(c.total))}</div>
              </div>
            ))}
          </div>
        </CardContent>
        </Card>
      </div>
      <ReembolsosDaOS osId={osId} />
    </div>
  );
}

/**
 * Uma célula do quadro de resultado.
 *
 * O que muda em relação ao que havia aqui: um valor ausente aparece como
 * ausente e diz o motivo, em vez de virar "R$ 0,00" — que se lê como um custo
 * medido de zero reais e não como "ninguém lançou".
 */
function CelulaResultado({ rotulo, campo, nota }: { rotulo: string; campo: Campo; nota?: string }) {
  const ausente = campo.tipo === "ausente";
  return (
    <div className="rounded border p-3">
      <div className="text-muted-foreground">{rotulo}</div>
      <div className={ausente ? "font-medium text-muted-foreground" : "font-semibold"}>
        {campo.texto}
      </div>
      {/* O motivo da ausência à vista: no title, só aparecia com o mouse parado. */}
      {ausente && campo.motivo && <div className="mt-0.5 text-xs text-muted-foreground">{campo.motivo}</div>}
      {nota && <div className="mt-0.5 text-xs text-muted-foreground">{nota}</div>}
    </div>
  );
}
