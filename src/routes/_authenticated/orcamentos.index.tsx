import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fromFinancialView } from "@/lib/supabase-financial-views";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FunilDoOrcamento } from "@/components/orcamento/funil-do-orcamento";
import { FilaAprovadosSemOs } from "@/components/orcamento/fila-aprovados-sem-os";
import { filaSemOs } from "@/domain/orcamentos/fila-sem-os";
import { hojeBr } from "@/lib/hoje-br";
import { OrcamentoComIa } from "@/components/orcamento/orcamento-com-ia";
import { QuadroDeOrcamentos } from "@/components/orcamento/quadro-de-orcamentos";
import { ETAPAS_DO_ENVIADO, etapaParaGravar, type EtapaDoEnviado } from "@/domain/orcamentos/quadro";
import { FUNCAO_DE_RENOVACAO, argumentosDaRenovacao } from "@/domain/orcamentos/renovacao";
import { mensagemDaFuncao } from "@/domain/orcamentos/acoes-do-orcamento";
import { Checkbox } from "@/components/ui/checkbox";
import { chaveWhatsApp } from "@/domain/documentos";
import { recebeWhatsApp } from "@/domain/documentos";
import { paisDoTelefone } from "@/domain/clientes/paises";
import { CampoDeTelefoneInternacional } from "@/components/bex/CampoDeTelefoneInternacional";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Plus, ArrowRight, FileText, LayoutGrid, List } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { StatusChip } from "@/components/bex/StatusChip";
import { KpiCard } from "@/components/bex/KpiCard";
import { DataPanel } from "@/components/bex/DataPanel";
import { mensagemErro } from "@/lib/erros";

import { DicaIcone } from "@/components/bex/Dica";
import { dicaCampo, dicaTela } from "@/lib/dicas";
import { Carregando } from "@/components/bex/Carregando";
import { erroDeGravacao } from "@/lib/gravacao";

export const Route = createFileRoute("/_authenticated/orcamentos/")({
  head: () => ({ meta: [{ title: "Orçamentos — BEX PRINT OS" }] }),
  component: OrcamentosPage,
});

const statusTone: Record<string, "cyan" | "magenta" | "lime" | "amber" | "muted"> = {
  rascunho: "muted",
  enviado: "cyan",
  aprovado: "lime",
  rejeitado: "magenta",
  expirado: "amber",
  convertido: "lime",
};
const statusLabel: Record<string, string> = {
  rascunho: "Rascunho",
  enviado: "Enviado",
  aprovado: "Aprovado",
  rejeitado: "Rejeitado",
  expirado: "Expirado",
  convertido: "Convertido em OS",
};

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const m2 = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²`;

function OrcamentosPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  // valor_total do orçamento é preço de venda: o vendedor precisa ver.
  // Custo/margem não aparecem nesta tela, então canSeeFinancials não entra aqui.
  const { canSeePrices, nivelDeVisao, hasPermission } = useAuth();
  // Converter em OS é `orcamentos.convert` (gerente, admin e o atendimento/vendedor, desde
  // 25/10/2026), e o banco só aceita orçamento aprovado. O botão aparece só onde a conversão é possível.
  const podeConverter = hasPermission("orcamentos.convert");
  // Mudar a etapa é editar o orçamento: o banco deixa quem tem orcamentos.create (policy "orc permission update").
  const podeMoverEtapa = hasPermission("orcamentos.create");
  // Renovar é a função renovar_orcamento_vencido, que exige criar e enviar (a mesma regra da tela do orçamento).
  const podeRenovarOrcamento = hasPermission("orcamentos.create") && hasPermission("orcamentos.send");
  const renovando = useRef(false);
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState("");
  // Cascas (25/10/2026): 26 orçamentos antigos, rejeitados ou expirados, sem nenhum valor — sobras
  // do botão que criava um orçamento por clique. Ficam escondidos; o botão abaixo mostra de novo.
  const [mostrarCascas, setMostrarCascas] = useState(false);
  // Lista ou quadro (31/10/2026): o quadro mostra o dinheiro de cada etapa, como o Painel de
  // Negociação do Holdprint. A escolha fica guardada neste navegador.
  const [visao, setVisao] = useState<"lista" | "quadro">("lista");
  useEffect(() => {
    try {
      if (window.localStorage.getItem("bexprint:orcamentos:visao") === "quadro") setVisao("quadro");
    } catch {
      /* sem armazenamento: segue na lista */
    }
  }, []);
  const escolherVisao = (v: "lista" | "quadro") => {
    setVisao(v);
    try {
      window.localStorage.setItem("bexprint:orcamentos:visao", v);
    } catch {
      /* ignora */
    }
  };

  const [form, setForm] = useState({
    cliente_id: "",
    contato_nome: "",
    contato_telefone: "",
    contato_email: "",
    titulo: "",
  });
  // Contato avulso com telefone vira cliente no ato (26/10/2026): 8 de 10 rascunhos estavam sem cliente,
  // e sem cliente a conversão em OS (e a automática) recusa. Desmarque para manter avulso.
  const [cadastrarContato, setCadastrarContato] = useState(true);
  // Peça 3D (27/10/2026): o orçamento nasce igual aos outros e a calculadora abre em cima.
  const [comecarPelo3d, setComecarPelo3d] = useState(false);

  const {
    data: orcamentos = [],
    isLoading,
    isSuccess: listaChegou,
    isError: listaFalhou,
  } = useQuery({
    queryKey: ["orcamentos", nivelDeVisao],
    queryFn: async () => {
      // select("*") se adapta à view do nível: nunca pede coluna que ela não tem.
      const { data, error } = await fromFinancialView("orcamentos", nivelDeVisao)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Quais aprovados esperam a OS: o mesmo filtro do aviso e do lembrete do banco. `sem_os_motivo`
  // (histórico que o dono mandou não cobrar) não existe nas visões, por isso a leitura é à parte.
  const filaDaOs = useQuery({
    queryKey: ["orcamentos", "fila-sem-os"],
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await (supabase as any)
        .from("orcamentos")
        .select("id")
        .eq("status", "aprovado")
        .is("os_id", null)
        .is("sem_os_motivo", null);
      if (error) throw error;
      return ((data ?? []) as { id: string }[]).map((o) => o.id);
    },
  });
  const linhasSemOs = useMemo(
    () => filaSemOs(orcamentos as any[], filaDaOs.data ?? [], hojeBr()),
    [orcamentos, filaDaOs.data],
  );
  // As linhas saem do cruzamento das duas leituras: sem uma delas, "0" seria mentira.
  const filaChegou = listaChegou && !!filaDaOs.data;

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-select"],
    queryFn: async () => {
      const { data } = await supabase.from("clientes").select("id, nome").order("nome");
      return data ?? [];
    },
  });

  // Orçamentos originados no módulo 3D (para exibir tipo e link no funil único)
  const { data: mapa3d = {} } = useQuery({
    queryKey: ["orcamentos-3d-map"],
    queryFn: async () => {
      const { data } = await supabase
        .from("orcamentos_3d")
        .select("id, orcamento_id")
        .not("orcamento_id", "is", null);
      const map: Record<string, string> = {};
      for (const r of data ?? []) if (r.orcamento_id) map[r.orcamento_id] = r.id;
      return map;
    },
  });

  // Metragem por orçamento (27/10/2026): a soma da área COBRADA dos itens, para ler na lista
  // "quanto de material" cada pedido leva sem abrir um por um.
  const idsDosOrcamentos = (orcamentos as any[]).map((o) => o.id as string);
  const { data: m2PorOrcamento = {} as Record<string, number> } = useQuery({
    queryKey: ["orcamentos-m2", idsDosOrcamentos.join(",")],
    enabled: idsDosOrcamentos.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("orcamento_itens_operacional")
        // A view operacional NÃO tem `origem_calculo`: pedir essa coluna derrubava a consulta
        // inteira e a coluna ficava toda "—" (a falha que se lê como vazio, 27/10/2026).
        .select("orcamento_id, area_cobrada, area_total, tipo_produto")
        .in("orcamento_id", idsDosOrcamentos);
      if (error) throw error;
      const soma: Record<string, number> = {};
      for (const i of (data ?? []) as any[]) {
        if (i.tipo_produto === "taxa_prazo") continue;
        const area = Number(i.area_cobrada ?? 0) || Number(i.area_total ?? 0) || 0;
        if (area > 0) soma[i.orcamento_id] = (soma[i.orcamento_id] ?? 0) + area;
      }
      return soma;
    },
  });

  // Só para quem vê preço: sem valor na view, "sem valor" seria chute.
  const ehCasca = (o: any) => canSeePrices && ["rejeitado", "expirado"].includes(o.status) && !(Number(o.valor_total ?? 0) > 0) && !o.os_id;
  const qtdCascas = useMemo(() => (orcamentos as any[]).filter(ehCasca).length, [orcamentos]);
  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const base = mostrarCascas ? (orcamentos as any[]) : (orcamentos as any[]).filter((o) => !ehCasca(o));
    if (!termo) return base;
    return base.filter((o) =>
      [o.numero, o.titulo, o.cliente_nome, o.contato_nome]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(termo)),
    );
  }, [orcamentos, busca, mostrarCascas]);

  const kpis = useMemo(() => {
    const lista = orcamentos as any[];
    // Virou OS é ter `os_id`, não o status: a conversão comum deixa o
    // orçamento "aprovado" (o portal e o painel do parceiro contam por ele),
    // e os 6 convertidos em 13/10 entravam em "em aberto".
    const viraramOs = lista.filter((o) => o.status === "convertido" || !!o.os_id);
    const abertos = lista.filter(
      (o) => !o.os_id && !["convertido", "rejeitado", "expirado"].includes(o.status),
    );
    const soma = (l: any[]) => l.reduce((a, o) => a + Number(o.valor_total ?? 0), 0);
    // Antes "Aguardando aprovação" contava enviado E aprovado: os 7 aprovados
    // de 07/10/2026 apareciam como se esperassem o cliente, quando esperavam
    // a gráfica converter. E "Valor total" somava rejeitado e convertido.
    const comCliente = lista.filter((o) => o.status === "enviado");
    return {
      abertos: abertos.length,
      comCliente: comCliente.length,
      valorComCliente: soma(comCliente),
      convertidos: viraramOs.length,
      valorEmAberto: soma(abertos),
    };
  }, [orcamentos]);

  // Trava enquanto grava (21/10/2026): os orçamentos #93 e #94 "PLACA
  // ACRILICA" nasceram com 0,08 s de diferença — dois toques no "Criar". O
  // mesmo defeito do "Novo cliente" (YRLEN ×5); a ref barra o segundo toque
  // antes mesmo do React redesenhar o botão desabilitado.
  const criandoRef = useRef(false);
  const [criando, setCriando] = useState(false);

  async function handleCreate() {
    if (criandoRef.current) return;
    if (!form.titulo) return toast.error("Título é obrigatório");
    if (!form.cliente_id && !form.contato_nome.trim())
      return toast.error("Informe um cliente cadastrado ou o nome do contato");
    criandoRef.current = true;
    setCriando(true);
    try {
      let clienteId = form.cliente_id || null;
      let contatoVirouCliente = false;
      if (!clienteId && cadastrarContato && form.contato_nome.trim() && chaveWhatsApp(form.contato_telefone)) {
        // Mesmo número já cadastrado: usa o cliente que existe em vez de duplicar.
        const chave = chaveWhatsApp(form.contato_telefone);
        const { data: existente, error: erroBusca } = await (supabase as any)
          .from("clientes")
          .select("id")
          .eq("telefone_normalizado", chave)
          .eq("ativo", true)
          .limit(2);
        if (erroBusca) {
          // Sem conseguir conferir duplicata, não cadastra: contato avulso é melhor que cliente repetido.
          toast.warning("Não consegui conferir se o cliente já existe; o orçamento segue com contato avulso.");
        } else if (existente?.length === 1) {
          clienteId = existente[0].id;
          contatoVirouCliente = true;
        } else if (existente.length === 0) {
          const { data: novo, error: erroCliente } = await (supabase as any)
            .from("clientes")
            .insert({
              nome: form.contato_nome.trim(),
              tipo: "pf",
              tipo_cliente: "pf",
              telefone: form.contato_telefone.trim(),
              whatsapp_principal: form.contato_telefone.trim(),
              // Contato de fora (+33…, +594…, +57…) nasce com o país dele: a coluna tem o padrão BR, e a lista de
              // clientes cobraria CPF/CNPJ de quem não tem.
              pais: paisDoTelefone(form.contato_telefone),
              email: form.contato_email.trim() || null,
            })
            .select("id")
            .single();
          if (erroCliente) toast.warning("Não consegui cadastrar o cliente; o orçamento segue com contato avulso.");
          else {
            clienteId = novo.id;
            contatoVirouCliente = true;
          }
        }
      }
      const { data: criado, error } = await supabase
        .from("orcamentos")
        .insert({
          cliente_id: clienteId,
          contato_nome: clienteId ? null : form.contato_nome.trim(),
          contato_telefone: clienteId ? null : form.contato_telefone.trim() || null,
          contato_email: clienteId ? null : form.contato_email.trim() || null,
          titulo: form.titulo,
          valor_total: 0,
          valor_subtotal: 0,
        } as any)
        .select("id")
        .single();
      if (error) return toast.error(mensagemErro(error));
      toast.success(
        contatoVirouCliente ? "Orçamento criado e cliente cadastrado — lance os produtos" : "Orçamento criado — lance os produtos",
      );
      setOpen(false);
      setForm({
        cliente_id: "",
        contato_nome: "",
        contato_telefone: "",
        contato_email: "",
        titulo: "",
      });
      qc.invalidateQueries({ queryKey: ["orcamentos"] });
      const novoId = (criado as { id: string } | null)?.id;
      if (novoId && comecarPelo3d) {
        try {
          sessionStorage.setItem("bex.orcamento.abrir3d", novoId);
        } catch {
          /* sem sessionStorage */
        }
      }
      setComecarPelo3d(false);
      if (novoId) navigate({ to: "/orcamentos/$id", params: { id: novoId } });
    } finally {
      criandoRef.current = false;
      setCriando(false);
    }
  }

  async function moverEtapa(orc: { id: string; numero?: unknown }, etapa: EtapaDoEnviado) {
    const error = erroDeGravacao(await supabase
      .from("orcamentos")
      .update({ etapa_comercial: etapaParaGravar(etapa) })
      .eq("id", orc.id)
      .select("id"));
    if (error) return toast.error(mensagemErro(error));
    qc.invalidateQueries({ queryKey: ["orcamentos"] });
    const rotulo = ETAPAS_DO_ENVIADO.find((e) => e.id === etapa)?.rotulo ?? etapa;
    toast.success(`Orçamento #${orc.numero}: ${rotulo.toLowerCase()}`);
  }

  // Expirado ou enviado vencido: a função do banco volta a Enviado com a validade contando de novo e a tela
  // abre o orçamento para mandar ao cliente pelo botão de sempre. Nada é enviado daqui. Se a função ainda não
  // existe no banco, a tela avisa e para: nunca grava o status por UPDATE direto.
  async function renovarOrcamento(orc: { id: string; numero?: unknown }) {
    if (renovando.current) return;
    renovando.current = true;
    let error: unknown;
    try {
      ({ error } = await (supabase.rpc as any)(FUNCAO_DE_RENOVACAO, argumentosDaRenovacao(orc.id)));
    } finally {
      renovando.current = false;
    }
    if (error) return toast.error(mensagemDaFuncao(error, "Não foi possível renovar o orçamento."));
    qc.invalidateQueries({ queryKey: ["orcamentos"] });
    toast.success(`Orçamento #${orc.numero}: validade renovada. Agora mande ao cliente pelo botão Enviar.`);
    navigate({ to: "/orcamentos/$id", params: { id: orc.id } });
  }

  async function converterEmOS(orc: any) {
    if (!orc.cliente_id)
      return toast.error(
        "Vincule um cliente cadastrado a este orçamento antes de convertê-lo em OS.",
      );
    const orc3dId = mapa3d[orc.id];
    const { data, error } = orc3dId
      ? await (supabase.rpc as any)("converter_orcamento_3d_em_os", { p_orcamento_3d_id: orc3dId })
      : await (supabase.rpc as any)("converter_orcamento_em_os", {
          p_orcamento_id: orc.id,
          p_opcoes: {},
        });
    if (error) return toast.error(mensagemErro(error));
    const osId =
      typeof data === "object" && data && "os_id" in data ? String((data as any).os_id) : "";
    qc.invalidateQueries({ queryKey: ["orcamentos"] });
    qc.invalidateQueries({ queryKey: ["kanban-os"] });
    // O código interno da OS não diz nada a ninguém: abre a OS criada.
    toast.success(`OS criada para o orçamento #${orc.numero}`, { description: "Abrindo a ordem de serviço." });
    if (osId) navigate({ to: "/os/$id", params: { id: osId } });
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        ajuda={dicaTela("/orcamentos")}
        breadcrumb="Print OS · Comercial"
        title="Orçamentos"
        description="Propostas comerciais e conversão em Ordens de Serviço."
        actions={
          <div className="flex flex-wrap items-center gap-2">
          <OrcamentoComIa />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" /> Novo orçamento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo orçamento</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="orcl-5-cliente" className="flex items-center gap-1.5">
                    Cliente
                    <DicaIcone texto={dicaCampo("/orcamentos", "Cliente")} rotulo="Cliente" />
                  </Label>
                  <Select
                    value={form.cliente_id || "__avulso"}
                    onValueChange={(v) =>
                      setForm({ ...form, cliente_id: v === "__avulso" ? "" : v })
                    }
                  >
                    <SelectTrigger id="orcl-5-cliente">
                      <SelectValue placeholder="Selecione um cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__avulso">Sem cadastro (contato avulso)</SelectItem>
                      {clientes.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Para virar OS é preciso ter cliente cadastrado; com telefone, o contato avulso é cadastrado por você.
                  </p>
                </div>
                {!form.cliente_id && (
                  <div className="grid gap-3 sm:grid-cols-3 rounded-lg border border-border/60 bg-card/40 p-3">
                    <div className="space-y-2">
                      <Label htmlFor="orcl-4-nome-do-contato" className="flex items-center gap-1.5">
                        Nome do contato *
                        <DicaIcone
                          texto={dicaCampo("/orcamentos", "Nome do contato *")}
                          rotulo="Nome do contato *"
                        />
                      </Label>
                      <Input id="orcl-4-nome-do-contato"
                        value={form.contato_nome}
                        onChange={(e) => setForm({ ...form, contato_nome: e.target.value })}
                        placeholder="Ex.: Marina (Instagram)"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="orcl-3-telefone" className="flex items-center gap-1.5">
                        Telefone
                        <DicaIcone texto={dicaCampo("/orcamentos", "Telefone")} rotulo="Telefone" />
                      </Label>
                      <CampoDeTelefoneInternacional
                        id="orcl-3-telefone"
                        valor={form.contato_telefone}
                        onChange={(contato_telefone) => setForm({ ...form, contato_telefone })}
                        placeholderBrasil="(00) 00000-0000"
                      />
                      {form.contato_telefone.trim() && !recebeWhatsApp(form.contato_telefone) && (
                        <p className="text-xs text-amber-500">
                          Esse número não parece um celular com WhatsApp (DDD + 9 dígitos). Para cliente de fora, escolha o país na bandeira. O envio pelo sistema não vai funcionar.
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="orcl-2-e-mail" className="flex items-center gap-1.5">
                        E-mail
                        <DicaIcone texto={dicaCampo("/orcamentos", "E-mail")} rotulo="E-mail" />
                      </Label>
                      <Input id="orcl-2-e-mail"
                        value={form.contato_email}
                        onChange={(e) => setForm({ ...form, contato_email: e.target.value })}
                        placeholder="contato@email.com"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-sm sm:col-span-3">
                      <Checkbox
                        checked={cadastrarContato}
                        onCheckedChange={(v) => setCadastrarContato(v === true)}
                      />
                      Cadastrar este contato como cliente (com telefone, já fica pronto para virar OS)
                    </label>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="orcl-1-titulo" className="flex items-center gap-1.5">
                    Título *
                    <DicaIcone texto={dicaCampo("/orcamentos", "Título *")} rotulo="Título *" />
                  </Label>
                  <Input id="orcl-1-titulo"
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={comecarPelo3d} onCheckedChange={(v) => setComecarPelo3d(v === true)} />
                  É uma peça de impressão 3D (abre a calculadora: print do fatiador, filamento, foto)
                </label>
                <p className="text-xs text-muted-foreground">
                  O valor é calculado automaticamente pelos produtos que você lançar na próxima
                  tela.
                </p>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleCreate} disabled={criando}>
                  {criando ? "Criando…" : "Criar"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          </div>
        }
      />

      <FilaAprovadosSemOs
        linhas={linhasSemOs}
        mostrarValores={canSeePrices}
        falhou={filaDaOs.isError || listaFalhou}
      />

      {podeConverter && <FunilDoOrcamento />}

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Orçamentos em aberto" value={kpis.abertos} tone="cyan" icon={FileText} />
        <KpiCard
          label="Aguardando o cliente"
          value={kpis.comCliente}
          tone="amber"
          hint={
            canSeePrices
              ? `Enviados ao cliente e ainda sem resposta. Total ${moeda(kpis.valorComCliente)}.`
              : "Enviados ao cliente e ainda sem resposta."
          }
        />
        <KpiCard
          label="Aprovados sem OS"
          value={filaChegou ? linhasSemOs.length : "—"}
          tone="magenta"
          hint={
            `O cliente aprovou e a produção ainda não foi avisada: falta "Converter em OS".` +
            (canSeePrices && filaChegou
              ? ` Total ${moeda(linhasSemOs.reduce((a, o) => a + Number(o.valor_total ?? 0), 0))}.`
              : "") +
            ` Já viraram OS: ${kpis.convertidos}.`
          }
        />
        <KpiCard
          label={canSeePrices ? "Valor em aberto" : "Total de orçamentos"}
          value={canSeePrices ? moeda(kpis.valorEmAberto) : orcamentos.length}
          tone="cyan"
          hint={
            canSeePrices
              ? "Soma dos orçamentos em aberto: rascunho, enviado e aprovado sem OS. Rejeitado, expirado e convertido ficam de fora."
              : undefined
          }
        />
      </div>

      <DataPanel
        busca={busca}
        onBusca={setBusca}
        placeholder="Buscar orçamento..."
        filtros={
          <div role="group" aria-label="Como ver os orçamentos" className="inline-flex rounded-lg border border-border bg-background p-0.5">
            {([
              ["lista", "Lista", List],
              ["quadro", "Quadro", LayoutGrid],
            ] as const).map(([id, rotulo, Icone]) => (
              <button
                key={id}
                type="button"
                aria-pressed={visao === id}
                onClick={() => escolherVisao(id)}
                className={
                  "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
                  (visao === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")
                }
              >
                <Icone className="h-4 w-4" aria-hidden="true" /> {rotulo}
              </button>
            ))}
          </div>
        }
        rodape={
          <>
            <span>
              Mostrando {filtrados.length} de {orcamentos.length} orçamentos
            </span>
            {qtdCascas > 0 && (
              <button
                type="button"
                className="ml-3 underline underline-offset-2 hover:text-foreground"
                aria-pressed={mostrarCascas}
                onClick={() => setMostrarCascas((v) => !v)}
              >
                {mostrarCascas ? "Esconder" : "Mostrar"} {qtdCascas} rejeitados/expirados sem valor
              </button>
            )}
          </>
        }
      >
        {visao === "quadro" ? (
          <QuadroDeOrcamentos
            orcamentos={filtrados}
            mostrarValores={canSeePrices}
            podeConverter={podeConverter}
            podeMover={podeMoverEtapa}
            podeRenovarOrcamento={podeRenovarOrcamento}
            aoAbrir={(id) => navigate({ to: "/orcamentos/$id", params: { id } })}
            aoConverter={(o) => converterEmOS(o)}
            aoMoverEtapa={(o, etapa) => moverEtapa(o, etapa)}
            aoRenovar={(o) => renovarOrcamento(o)}
          />
        ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead className="hidden md:table-cell">Metragem</TableHead>
              <TableHead>Status</TableHead>
              {canSeePrices && <TableHead>Valor</TableHead>}
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={8} className="py-2">
                  <Carregando />
                </TableCell>
              </TableRow>
            )}
            {!isLoading && filtrados.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  Nenhum orçamento
                </TableCell>
              </TableRow>
            )}
            {filtrados.map((o: any) => {
              return (
                <TableRow
                  key={o.id}
                  className="cursor-pointer"
                  onClick={() => navigate({ to: "/orcamentos/$id", params: { id: o.id } })}
                >
                  <TableCell className="font-mono text-xs text-[color:var(--bex-cyan)]">
                    #{o.numero}
                  </TableCell>
                  <TableCell className="font-bold text-foreground">{o.titulo}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {mapa3d[o.id] ? (
                      <Link to="/orcamento-3d/$id" params={{ id: mapa3d[o.id] }}>
                        <StatusChip label="Impressão 3D" tone="magenta" />
                      </Link>
                    ) : (
                      <StatusChip label="Comunicação visual" tone="cyan" />
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {o.cliente_nome ?? (
                      <span className="inline-flex items-center gap-1.5">
                        {o.contato_nome ?? "—"}
                        <StatusChip label="sem cadastro" tone="amber" />
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs tabular-nums">
                    {m2PorOrcamento[o.id] > 0 ? m2(m2PorOrcamento[o.id]) : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    <StatusChip
                      label={statusLabel[o.status] ?? o.status}
                      tone={statusTone[o.status] ?? "muted"}
                    />
                    {o.status === "enviado" && o.etapa_comercial && (
                      <div className="mt-1 text-sm text-muted-foreground">
                        {ETAPAS_DO_ENVIADO.find((e) => e.id === o.etapa_comercial)?.rotulo ?? o.etapa_comercial}
                      </div>
                    )}
                  </TableCell>
                  {canSeePrices && (
                    <TableCell className="font-bold text-foreground">
                      {moeda(Number(o.valor_total))}
                    </TableCell>
                  )}
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    {/* Só aprovado e sem OS: em rascunho, enviado ou rejeitado o
                        banco recusa ("Orçamento sem versão aprovada"), e o botão
                        em todas as linhas escondia quais 7 esperavam a gráfica. */}
                    {podeConverter && o.status === "aprovado" && !o.os_id && (
                      <Button size="sm" onClick={() => converterEmOS(o)}>
                        Converter em OS <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    )}
                    {o.os_id && (
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/os/$id" params={{ id: o.os_id }}>
                          Ver a OS <ArrowRight className="h-3 w-3 ml-1" />
                        </Link>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        )}
      </DataPanel>
    </div>
  );
}
