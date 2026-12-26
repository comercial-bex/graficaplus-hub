import { totalRecebido } from "@/domain/financeiro/pagamentos-validos";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useState, useMemo, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fromFinancialView, type NivelDeVisao } from "@/lib/supabase-financial-views";
import { AcessoPortalCard } from "@/components/cliente/acesso-portal-card";
import { abrirConversaDoCliente } from "@/lib/api/whatsapp-caixa.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Star,
  FileText,
  DollarSign,
  Package,
  Calendar,
  MessageCircle,
  ChevronRight,
  Paperclip,
} from "lucide-react";
import { DialogoDeLayouts } from "@/components/orcamento/layouts-do-item";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";

import { Dica, DicaIcone } from "@/components/bex/Dica";
import { dicaTela } from "@/lib/dicas";
import { formatBRL } from "@/lib/produtos-catalogo";
import { Carregando } from "@/components/bex/Carregando";
import { RelacionadosDoCliente } from "@/components/relacionados/relacionados-das-fichas";
import { CampoDocumento } from "@/components/campo-documento";
import {
  CamposDeCanais,
  CamposDeInscricao,
  CampoDeOrigem,
  SecaoRecolhivel,
} from "@/components/cliente/campos-da-ficha";
import { apenasDigitos, formatarCEP, formatarTelefone, validarDocumento } from "@/domain/documentos";
import {
  camposDaFichaParaGravar,
  preencherEnderecoDoCep,
  preencherSoOQueFalta,
  problemaDaFicha,
  rotuloDaInscricaoEstadual,
} from "@/domain/clientes/ficha-do-cliente";
import { rotuloDaOrigem } from "@/domain/crm/origens";
import { CampoDeTelefoneComPais, SeletorDePais } from "@/components/cliente/campo-de-pais";
import { CampoDeCep } from "@/components/cliente/campo-de-cep";
import { HistoricoDoCliente } from "@/components/cliente/historico-do-cliente";
import { bandeira, ehBrasil, paisPorCodigo, trocarDePais } from "@/domain/clientes/paises";
import { recebeWhatsApp } from "@/domain/documentos";
import { formatarData } from "@/domain/os/prazo";
import type { DadosCNPJ } from "@/lib/api/cnpj.server";
import { erroDeGravacao } from "@/lib/gravacao";
export const Route = createFileRoute("/_authenticated/clientes/$id")({
  head: () => ({ meta: [{ title: "Cliente — BEX PRINT OS" }] }),
  component: ClienteDetailPage,
});

function ClienteDetailPage() {
  const { id } = Route.useParams();
  const { canSeeFinancials, canSeePrices, nivelDeVisao, hasAnyRole, hasPermission } = useAuth();
  const canDelete = hasAnyRole(["admin", "gestor"]);
  // Mesma regra do banco para gravar em clientes e contatos.
  const podeEditar = hasAnyRole(["admin", "gestor", "vendedor"]);
  // Conversar no WhatsApp (20/10/2026): a caixa de entrada só conhecia conversa que
  // CHEGOU pelo Z-API; cliente cadastrado que ainda não escreveu não tinha como ser
  // chamado. A função acha a conversa dele (e liga ao cliente) ou cria uma vazia.
  const podeConversar = hasPermission("whatsapp.reply");
  const [abrindoConversa, setAbrindoConversa] = useState(false);
  // Pelo servidor, como toda escrita da caixa (AGENTS.md): a função SQL só
  // aceita a chave de serviço.
  const abrirConversa = useServerFn(abrirConversaDoCliente);
  async function conversarNoWhatsApp() {
    setAbrindoConversa(true);
    try {
      const r = await abrirConversa({ data: { clienteId: id } });
      if (r.nova) toast.success("Conversa aberta. Escreva a primeira mensagem.");
      navigate({ to: "/whatsapp", search: { conversa: r.id } });
    } catch (e) {
      toast.error(mensagemErro(e));
    } finally {
      setAbrindoConversa(false);
    }
  }
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: cliente, isLoading } = useQuery({
    queryKey: ["cliente", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("*, vendedor:usuarios!clientes_vendedor_id_fkey(id, nome)")
        .eq("id", id)
        .single();
      if (error) {
        // fallback sem FK relationship
        const r = await supabase.from("clientes").select("*").eq("id", id).single();
        if (r.error) throw r.error;
        return r.data;
      }
      return data;
    },
  });

  async function toggleAtivo() {
    if (!cliente) return;
    const error = erroDeGravacao(await supabase
      .from("clientes")
      .update({ ativo: !cliente.ativo })
      .eq("id", id)
      .select("id"));
    if (error) return toast.error(mensagemErro(error));
    toast.success(cliente.ativo ? "Cliente desativado" : "Cliente reativado");
    qc.invalidateQueries({ queryKey: ["cliente", id] });
    qc.invalidateQueries({ queryKey: ["clientes"] });
  }

  async function handleDelete() {
    const error = erroDeGravacao(await supabase.from("clientes").delete().eq("id", id).select("id"));
    if (error) return toast.error(mensagemErro(error));
    toast.success("Cliente excluído");
    qc.invalidateQueries({ queryKey: ["clientes"] });
    navigate({ to: "/clientes" });
  }

  if (isLoading) return <Carregando tela />;
  if (!cliente) return <div className="p-6">Cliente não encontrado</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex items-start gap-3">
          <Link to="/clientes">
            <Button variant="ghost" size="icon" aria-label="Voltar para clientes">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <Avatar className="h-16 w-16">
            <AvatarImage src={cliente.logo_url ?? undefined} />
            <AvatarFallback className="text-xl">
              {cliente.nome.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{cliente.tipo.toUpperCase()}</Badge>
              <Badge variant={cliente.ativo ? "default" : "outline"}>
                {cliente.ativo ? "Ativo" : "Inativo"}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{cliente.nome}</h1>
              <DicaIcone texto={dicaTela("/clientes")} rotulo="Cliente" lado="bottom" className="h-5 w-5" />
            </div>
            <p className="text-sm text-muted-foreground">
              {[cliente.documento, cliente.email, cliente.telefone].filter(Boolean).join(" · ") ||
                "Sem dados de contato"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {podeConversar && cliente.ativo && (
            <Button variant="outline" onClick={conversarNoWhatsApp} disabled={abrindoConversa} className="h-11 md:h-9">
              <MessageCircle className="h-4 w-4 mr-1" />
              {abrindoConversa ? "Abrindo…" : "Conversar no WhatsApp"}
            </Button>
          )}
          <div className="flex items-center gap-2 text-sm">
            <Switch
              checked={cliente.ativo}
              onCheckedChange={toggleAtivo}
              disabled={!podeEditar}
              aria-label="Cliente ativo"
            />
            <span className="text-muted-foreground">{cliente.ativo ? "Ativo" : "Inativo"}</span>
          </div>
          {podeEditar && <EditClienteDialog cliente={cliente} />}
          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Excluir cliente">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir cliente?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação não pode ser desfeita. OS, orçamentos e pagamentos vinculados podem
                    ser afetados.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <StatsCard
        clienteId={id}
        canSeeFinancials={canSeeFinancials}
        canSeePrices={canSeePrices}
        nivelDeVisao={nivelDeVisao}
      />

      {/* O que o cliente deve e se é parceiro (Onda 1 do diagnóstico de 23/11/2026). */}
      <RelacionadosDoCliente clienteId={id} />

      <Tabs defaultValue="resumo">
        <TabsList>
          <TabsTrigger value="resumo">Dados</TabsTrigger>
          <TabsTrigger value="contatos">Responsáveis</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
          <TabsTrigger value="os">OS</TabsTrigger>
          <TabsTrigger value="orcamentos">Orçamentos</TabsTrigger>
          <TabsTrigger value="portal">Portal</TabsTrigger>
          {canSeeFinancials && <TabsTrigger value="pagamentos">Pagamentos</TabsTrigger>}
        </TabsList>
        <TabsContent value="resumo">
          <DadosTab cliente={cliente} />
        </TabsContent>
        <TabsContent value="historico">
          <HistoricoDoCliente clienteId={id} cadastradoEm={cliente.created_at} />
        </TabsContent>
        <TabsContent value="contatos">
          <ContatosTab clienteId={id} podeEditar={podeEditar} />
        </TabsContent>
        <TabsContent value="os">
          <OSTab clienteId={id} nivelDeVisao={nivelDeVisao} />
        </TabsContent>
        <TabsContent value="orcamentos">
          <OrcamentosTab
            clienteId={id}
            canSeePrices={canSeePrices}
            nivelDeVisao={nivelDeVisao}
            podeAnexar={hasPermission("orcamentos.update")}
          />
        </TabsContent>
        <TabsContent value="portal">
          <AcessoPortalCard clienteId={id} />
        </TabsContent>
        {canSeeFinancials && (
          <TabsContent value="pagamentos">
            <PagamentosTab clienteId={id} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function StatsCard({
  clienteId,
  canSeeFinancials,
  canSeePrices,
  nivelDeVisao,
}: {
  clienteId: string;
  canSeeFinancials: boolean;
  canSeePrices: boolean;
  nivelDeVisao: NivelDeVisao;
}) {
  const { data } = useQuery({
    queryKey: ["cliente-stats", clienteId, nivelDeVisao],
    queryFn: async () => {
      const [os, orc, pag] = await Promise.all([
        fromFinancialView("ordens_servico", nivelDeVisao)
          .select(
            // valor_total existe nas views comercial e financeiro; a operacional não tem
            // nenhuma coluna de dinheiro — pedir uma que não existe derruba a consulta inteira.
            canSeePrices ? "id, valor_total, status, created_at" : "id, status, created_at",
          )
          .eq("cliente_id", clienteId),
        fromFinancialView("orcamentos", nivelDeVisao)
          .select("id, status")
          .eq("cliente_id", clienteId),
        supabase
          .from("pagamentos")
          .select("id, valor, status, pagamento_estornado_id, ordens_servico!inner(cliente_id)")
          .eq("ordens_servico.cliente_id", clienteId),
      ]);
      const osData = os.data ?? [];
      const orcData = orc.data ?? [];
      const pagData = pag.data ?? [];
      const faturamento = canSeeFinancials
        ? totalRecebido(pagData as any[])
        : 0;
      const totalOS = osData.length;
      // Ticket médio é preço de venda (valor_total da OS): o vendedor vê.
      // Faturamento vem de pagamentos (RLS financeiro.read): segue em canSeeFinancials.
      const ticket =
        canSeePrices && totalOS > 0
          ? osData.reduce((s: number, o: any) => s + Number(o.valor_total || 0), 0) / totalOS
          : 0;
      const ultimaOS = osData.sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))[0]
        ?.created_at;
      return { totalOS, totalOrc: orcData.length, faturamento, ticket, ultimaOS };
    },
  });
  if (!data) return null;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatTile
        icon={<Package className="h-4 w-4" />}
        label="Total de OS"
        value={String(data.totalOS)}
      />
      <StatTile
        icon={<FileText className="h-4 w-4" />}
        label="Orçamentos"
        value={String(data.totalOrc)}
      />
      {canSeeFinancials && (
        <StatTile
          icon={<DollarSign className="h-4 w-4" />}
          label="Faturamento"
          value={formatBRL(data.faturamento)}
        />
      )}
      {canSeePrices && (
        <StatTile
          icon={<DollarSign className="h-4 w-4" />}
          label="Ticket médio"
          value={formatBRL(data.ticket)}
        />
      )}
      {!canSeeFinancials && (
        <StatTile
          icon={<Calendar className="h-4 w-4" />}
          label="Última OS"
          value={data.ultimaOS ? new Date(data.ultimaOS).toLocaleDateString("pt-BR") : "—"}
        />
      )}
      {!canSeePrices && <StatTile icon={<Calendar className="h-4 w-4" />} label="" value="" />}
    </div>
  );
}

function StatTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  if (!label) return <div />;
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {icon}
          {label}
        </div>
        <div className="text-2xl font-bold mt-1">{value}</div>
      </CardContent>
    </Card>
  );
}

function EditClienteDialog({ cliente }: { cliente: any }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>(cliente);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setForm(cliente);
  }, [cliente]);

  const { data: vendedores = [] } = useQuery({
    queryKey: ["vendedores"],
    queryFn: async () =>
      (await supabase.from("usuarios").select("id, nome").eq("ativo", true).order("nome")).data ??
      [],
  });

  async function handleLogoUpload(file: File) {
    if (!file.type.startsWith("image/")) return toast.error("Envie um arquivo de imagem (PNG ou JPG).");
    if (file.size > 2 * 1024 * 1024) return toast.error("A imagem deve ter no máximo 2 MB.");
    setUploading(true);
    try {
      // O bucket "avatares" só aceita gravação dentro da pasta do usuário logado.
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) return toast.error("Sua sessão expirou. Entre novamente.");

      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const path = `${userId}/clientes/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("avatares")
        .upload(path, file, { upsert: false, contentType: file.type });
      if (error) return toast.error(mensagemErro(error, "Não foi possível enviar a logo."));

      // Bucket privado: guardamos uma URL assinada de longa duração em vez de URL pública.
      const { data, error: erroUrl } = await supabase.storage
        .from("avatares")
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      if (erroUrl || !data?.signedUrl) {
        return toast.error(mensagemErro(erroUrl, "Logo enviada, mas não foi possível gerar o link de exibição."));
      }
      setForm((atual: any) => ({ ...atual, logo_url: data.signedUrl }));
      toast.success("Logo enviada");
    } finally {
      setUploading(false);
    }
  }


  async function save() {
    if (!form.nome?.trim()) return toast.error("Nome é obrigatório");
    // Documento alterado tem de ser válido. O que já estava gravado e não foi mexido passa,
    // para um cadastro antigo com número errado não impedir de corrigir o telefone.
    const docNovo = apenasDigitos(form.documento ?? "");
    const docAntigo = apenasDigitos(cliente.documento ?? "");
    const ehPj = form.tipo === "pj";
    if (docNovo && docNovo !== docAntigo && !validarDocumento(docNovo, ehPj ? "cnpj" : "cpf")) {
      return toast.error(`${ehPj ? "CNPJ" : "CPF"} inválido`, {
        description: "Confira os dígitos ou deixe o campo vazio.",
      });
    }
    // Documento é obrigatório para cliente do Brasil. Quem já tinha um não pode apagá-lo; quem nunca
    // teve (cadastro antigo) salva com um aviso, para um telefone errado não ficar preso à busca do CPF.
    if (ehBrasil(form.pais) && !docNovo) {
      if (docAntigo) {
        return toast.error("O CPF ou CNPJ não pode ficar vazio", {
          description: "Cliente do Brasil precisa do documento. Se ele é de fora, troque o país.",
        });
      }
      toast.warning("Cliente sem CPF ou CNPJ", {
        description: "Salvei assim, mas complete quando puder: é o que fecha o cadastro.",
      });
    }
    if (!ehBrasil(form.pais) && form.telefone && !recebeWhatsApp(form.telefone)) {
      return toast.error("Esse número não recebe WhatsApp", {
        description: "Para cliente de fora, escolha o código do país e escreva o número inteiro.",
      });
    }
    const problema = problemaDaFicha(form);
    if (problema) return toast.error(problema);
    // Envia apenas colunas editáveis: campos gerados pelo banco (ex.: telefone_normalizado)
    // ou de controle (id/created_at) fazem o update falhar.
    const camposEditaveis = [
      "tipo", "nome", "razao_social", "nome_fantasia", "documento", "cpf_cnpj",
      "email", "telefone", "whatsapp_principal", "endereco", "bairro", "cidade",
      "estado", "cep", "observacoes", "logo_url", "origem", "status", "tipo_cliente", "ativo",
      "pais", "possui_inscricao_estadual", "inscricao_estadual", "inscricao_municipal", "telefone_2",
      "telefone_3", "email_nota_fiscal", "email_boleto", "site",
    ] as const;
    const payload: Record<string, unknown> = { vendedor_id: form.vendedor_id || null };
    for (const campo of camposEditaveis) {
      if (campo in form) payload[campo] = form[campo] ?? null;
    }
    // Texto vazio vira nulo, site ganha https:// e a inscrição estadual só vale com "sim".
    Object.assign(payload, camposDaFichaParaGravar(form));
    // Inscrição é coisa de empresa: quem virou pessoa física não leva a sobra.
    if (form.tipo === "pf") {
      payload.possui_inscricao_estadual = "nao_informado";
      payload.inscricao_estadual = null;
      payload.inscricao_municipal = null;
    }
    const error = erroDeGravacao(await supabase.from("clientes").update(payload as any).eq("id", cliente.id).select("id"));

    if (error) return toast.error(mensagemErro(error));
    toast.success("Salvo");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["cliente", cliente.id] });
    qc.invalidateQueries({ queryKey: ["clientes"] });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Pencil className="h-4 w-4 mr-2" /> Editar
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar cliente</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={form.logo_url ?? undefined} />
              <AvatarFallback>{form.nome?.charAt(0).toUpperCase() || "?"}</AvatarFallback>
            </Avatar>
            <Label htmlFor="logo-edit" className="cursor-pointer">
              <div className="inline-flex items-center gap-2 px-3 py-2 text-sm border rounded-md hover:bg-accent">
                <Upload className="h-4 w-4" /> {uploading ? "Enviando..." : "Trocar logo"}
              </div>
              <input
                id="logo-edit"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])}
              />
            </Label>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="md:col-span-2">
              <SeletorDePais
                valor={form.pais}
                onChange={(codigo) => setForm((atual: any) => ({ ...atual, ...trocarDePais(atual, codigo) }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cliente-edit-tipo">Tipo</Label>
              <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                <SelectTrigger id="cliente-edit-tipo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pj">PJ</SelectItem>
                  <SelectItem value="pf">PF</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cliente-edit-vendedor">Vendedor</Label>
              <Select
                value={form.vendedor_id || "none"}
                onValueChange={(v) => setForm({ ...form, vendedor_id: v === "none" ? null : v })}
              >
                <SelectTrigger id="cliente-edit-vendedor">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem responsável</SelectItem>
                  {vendedores.map((v: any) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="cliente-edit-nome">Nome *</Label>
              <Input id="cliente-edit-nome"
                maxLength={200}
                value={form.nome || ""}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="cliente-edit-razao-social">Razão social</Label>
              <Input id="cliente-edit-razao-social"
                maxLength={200}
                value={form.razao_social || ""}
                onChange={(e) => setForm({ ...form, razao_social: e.target.value })}
              />
            </div>
            {ehBrasil(form.pais) && (
            <div className="space-y-2">
              <CampoDocumento
                tipo={form.tipo === "pj" ? "cnpj" : "cpf"}
                // Tipo e documento andam juntos: trocar um limpa o outro (tamanhos diferentes).
                onTipoChange={(t) =>
                  setForm((atual: any) => ({
                    ...atual,
                    tipo: t === "cnpj" ? "pj" : "pf",
                    documento: "",
                  }))
                }
                valor={form.documento || ""}
                onValorChange={(v) => setForm((atual: any) => ({ ...atual, documento: v }))}
                onDadosEncontrados={(dados: DadosCNPJ) =>
                  setForm((atual: any) =>
                    preencherSoOQueFalta(atual, dados, { cep: formatarCEP, telefone: formatarTelefone }),
                  )
                }
              />
            </div>
            )}
            <CampoDeTelefoneComPais
              id="cliente-telefone"
              rotulo="WhatsApp"
              pais={form.pais}
              valor={form.telefone || ""}
              onChange={(telefone) => setForm((atual: any) => ({ ...atual, telefone }))}
              invalido={!!(form.telefone || "").trim() && !recebeWhatsApp(form.telefone)}
            />
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="cliente-edit-email">E-mail</Label>
              <Input id="cliente-edit-email"
                type="email"
                maxLength={150}
                value={form.email || ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="cliente-edit-endereco">Endereço</Label>
              <Input id="cliente-edit-endereco"
                maxLength={250}
                value={form.endereco || ""}
                onChange={(e) => setForm({ ...form, endereco: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cliente-edit-cidade">Cidade</Label>
              <Input id="cliente-edit-cidade"
                maxLength={100}
                value={form.cidade || ""}
                onChange={(e) => setForm({ ...form, cidade: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="cliente-edit-uf">UF</Label>
                <Input id="cliente-edit-uf"
                  maxLength={2}
                  value={form.estado || ""}
                  onChange={(e) => setForm({ ...form, estado: e.target.value.toUpperCase() })}
                />
              </div>
              {ehBrasil(form.pais) ? (
                <CampoDeCep
                  id="cliente-cep"
                  valor={form.cep || ""}
                  onValorChange={(cep) => setForm((atual: any) => ({ ...atual, cep }))}
                  onEncontrado={(d) => setForm((atual: any) => preencherEnderecoDoCep(atual, d))}
                />
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="cliente-edit-cep">Código postal</Label>
                  <Input id="cliente-edit-cep"
                    maxLength={12}
                    value={form.cep || ""}
                    onChange={(e) => setForm({ ...form, cep: e.target.value })}
                  />
                </div>
              )}
            </div>
            <div className="md:col-span-2">
              <CampoDeOrigem
                valor={form.origem}
                onChange={(origem) => setForm((atual: any) => ({ ...atual, origem }))}
              />
            </div>
            {form.tipo === "pj" && ehBrasil(form.pais) && (
              <div className="md:col-span-2">
                <SecaoRecolhivel
                  titulo="Documentos fiscais"
                  dica="Inscrição estadual e municipal, para a nota fiscal."
                  abertaDeInicio={form.possui_inscricao_estadual === "sim" || !!form.inscricao_municipal}
                >
                  <CamposDeInscricao
                    valor={form}
                    onChange={(p) => setForm((atual: any) => ({ ...atual, ...p }))}
                  />
                </SecaoRecolhivel>
              </div>
            )}
            <div className="md:col-span-2">
              <SecaoRecolhivel
                titulo="Outros contatos"
                dica="Telefones extras, e-mail da nota e do boleto, site."
                abertaDeInicio={
                  !!(form.telefone_2 || form.telefone_3 || form.email_nota_fiscal || form.email_boleto || form.site)
                }
              >
                <CamposDeCanais
                  valor={form}
                  onChange={(p) => setForm((atual: any) => ({ ...atual, ...p }))}
                />
              </SecaoRecolhivel>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="cliente-edit-observacoes">Observações</Label>
              <Textarea id="cliente-edit-observacoes"
                rows={3}
                maxLength={1000}
                value={form.observacoes || ""}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={save}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DadosTab({ cliente }: { cliente: any }) {
  return (
    <Card>
      <CardContent className="p-6 grid md:grid-cols-2 gap-4 text-sm">
        <div>
          <Label className="text-xs text-muted-foreground">Razão social</Label>
          <div>{cliente.razao_social || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Vendedor responsável</Label>
          <div>{cliente.vendedor?.nome || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Endereço</Label>
          <div>{cliente.endereco || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Cidade/UF</Label>
          <div>
            {cliente.cidade || "—"} / {cliente.estado || "—"}
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">CEP</Label>
          <div>{cliente.cep || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">País</Label>
          <div>
            {bandeira(cliente.pais ?? "BR")} {paisPorCodigo(cliente.pais ?? "BR")?.nome ?? cliente.pais}
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Origem do cliente</Label>
          <div className={cliente.origem ? "" : "text-muted-foreground"}>{rotuloDaOrigem(cliente.origem)}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Inscrição estadual</Label>
          <div>{rotuloDaInscricaoEstadual(cliente.possui_inscricao_estadual, cliente.inscricao_estadual)}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Inscrição municipal</Label>
          <div>{cliente.inscricao_municipal || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Telefones adicionais</Label>
          <div>{[cliente.telefone_2, cliente.telefone_3].filter(Boolean).join(" · ") || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">E-mail para nota fiscal</Label>
          <div>{cliente.email_nota_fiscal || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">E-mail para boleto</Label>
          <div>{cliente.email_boleto || "—"}</div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Site</Label>
          <div>
            {cliente.site ? (
              <a
                href={cliente.site}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link underline-offset-2 hover:underline"
              >
                {cliente.site}
              </a>
            ) : (
              "—"
            )}
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Cadastrado em</Label>
          <div>{new Date(cliente.created_at).toLocaleDateString("pt-BR")}</div>
        </div>
        <div className="md:col-span-2">
          <Label className="text-xs text-muted-foreground">Observações</Label>
          <div className="whitespace-pre-wrap">{cliente.observacoes || "—"}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function ContatosTab({ clienteId, podeEditar }: { clienteId: string; podeEditar: boolean }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({ nome: "", telefone: "", email: "", cargo: "" });
  const { data = [] } = useQuery({
    queryKey: ["contatos", clienteId],
    queryFn: async () =>
      (
        await supabase
          .from("cliente_contatos")
          .select("*")
          .eq("cliente_id", clienteId)
          .order("principal", { ascending: false })
      ).data ?? [],
  });

  async function add() {
    if (!form.nome.trim()) return toast.error("Nome obrigatório");
    const { error } = await supabase
      .from("cliente_contatos")
      .insert({ ...form, cliente_id: clienteId });
    if (error) return toast.error(mensagemErro(error));
    setForm({ nome: "", telefone: "", email: "", cargo: "" });
    qc.invalidateQueries({ queryKey: ["contatos", clienteId] });
  }

  async function togglePrincipal(c: any) {
    if (!c.principal) {
      const error = erroDeGravacao(await supabase
        .from("cliente_contatos")
        .update({ principal: false })
        .eq("cliente_id", clienteId)
        .select("id"));
      if (error) return toast.error(mensagemErro(error));
    }
    const error = erroDeGravacao(
      await supabase.from("cliente_contatos").update({ principal: !c.principal }).eq("id", c.id).select("id"),
    );
    if (error) toast.error(mensagemErro(error));
    qc.invalidateQueries({ queryKey: ["contatos", clienteId] });
  }

  async function remove(id: string) {
    const error = erroDeGravacao(await supabase.from("cliente_contatos").delete().eq("id", id).select("id"));
    if (error) return toast.error(mensagemErro(error));
    qc.invalidateQueries({ queryKey: ["contatos", clienteId] });
  }

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        {podeEditar && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          <Input
            placeholder="Nome"
            maxLength={100}
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
          />
          <Input
            placeholder="Cargo"
            maxLength={50}
            value={form.cargo}
            onChange={(e) => setForm({ ...form, cargo: e.target.value })}
          />
          <Input
            placeholder="Telefone (de fora: +código)"
            maxLength={24}
            value={form.telefone}
            onChange={(e) => setForm({ ...form, telefone: e.target.value })}
          />
          <Input
            placeholder="E-mail"
            type="email"
            maxLength={150}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Button onClick={add} aria-label="Adicionar contato">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10"></TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Cargo</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead className="w-20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Sem contatos
                </TableCell>
              </TableRow>
            )}
            {data.map((c: any) => (
              <TableRow key={c.id}>
                <TableCell>
                  <Dica texto={c.principal ? "Contato principal" : "Marcar como contato principal"}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => togglePrincipal(c)}
                      disabled={!podeEditar}
                      aria-label={c.principal ? "Contato principal" : "Marcar como contato principal"}
                    >
                      <Star
                        className={`h-4 w-4 ${c.principal ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
                      />
                    </Button>
                  </Dica>
                </TableCell>
                <TableCell className="font-medium">{c.nome}</TableCell>
                <TableCell>{c.cargo || "—"}</TableCell>
                <TableCell>{c.telefone || "—"}</TableCell>
                <TableCell>{c.email || "—"}</TableCell>
                <TableCell>
                  {podeEditar && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label={`Remover contato ${c.nome ?? ""}`.trim()}
                    onClick={() => remove(c.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function OSTab({ clienteId, nivelDeVisao }: { clienteId: string; nivelDeVisao: NivelDeVisao }) {
  const navigate = useNavigate();
  const { data = [] } = useQuery({
    queryKey: ["os-cliente", clienteId, nivelDeVisao],
    queryFn: async () =>
      (
        // select("*") é seguro em qualquer nível: só traz as colunas que a view tem.
        await fromFinancialView("ordens_servico", nivelDeVisao)
          .select("*")
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: false })
      ).data ?? [],
  });
  return (
    <Card>
      <CardContent className="p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Prazo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Sem OS
                </TableCell>
              </TableRow>
            )}
            {data.map((o: any) => (
              <TableRow
                key={o.id}
                className="cursor-pointer"
                onClick={() => navigate({ to: "/os/$id", params: { id: o.id } })}
              >
                <TableCell>
                  <Link
                    to="/os/$id"
                    params={{ id: o.id }}
                    className="text-link hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    #{o.numero}
                  </Link>
                </TableCell>
                <TableCell>{o.titulo}</TableCell>
                <TableCell>
                  <Badge variant="outline">{o.status.replace(/_/g, " ")}</Badge>
                </TableCell>
                <TableCell>{formatarData(o.prazo_entrega)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function OrcamentosTab({
  clienteId,
  canSeePrices,
  nivelDeVisao,
  podeAnexar,
}: {
  clienteId: string;
  canSeePrices: boolean;
  nivelDeVisao: NivelDeVisao;
  podeAnexar: boolean;
}) {
  const navigate = useNavigate();
  // Clicar na linha abre os ITENS aqui mesmo (27/10/2026): a lista era só número, título, status e
  // valor, e para saber o que tinha dentro e anexar a arte era preciso abrir cada orçamento.
  const [aberto, setAberto] = useState<string | null>(null);
  const [anexando, setAnexando] = useState<{ orcamentoId: string; item: { id: string; descricao: string; numero: number } } | null>(null);
  const { data = [] } = useQuery({
    queryKey: ["orc-cliente", clienteId, nivelDeVisao],
    queryFn: async () =>
      (
        // select("*") é seguro em qualquer nível: só traz as colunas que a view tem.
        await fromFinancialView("orcamentos", nivelDeVisao)
          .select("*")
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: false })
      ).data ?? [],
  });
  return (
    <Card>
      <CardContent className="p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>#</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Status</TableHead>
              {canSeePrices && <TableHead>Valor</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  Sem orçamentos
                </TableCell>
              </TableRow>
            )}
            {data.map((o: any) => {
              const expandido = aberto === o.id;
              return (
                <Fragment key={o.id}>
                  <TableRow
                    className="cursor-pointer"
                    aria-expanded={expandido}
                    onClick={() => setAberto(expandido ? null : o.id)}
                  >
                    <TableCell>
                      <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${expandido ? "rotate-90" : ""}`} />
                    </TableCell>
                    <TableCell>
                      <Link
                        to="/orcamentos/$id"
                        params={{ id: o.id }}
                        className="text-link hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        #{o.numero}
                      </Link>
                    </TableCell>
                    <TableCell>{o.titulo}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{o.status}</Badge>
                    </TableCell>
                    {canSeePrices && <TableCell>R$ {Number(o.valor_total).toFixed(2)}</TableCell>}
                  </TableRow>
                  {expandido && (
                    <TableRow>
                      <TableCell colSpan={5} className="bg-muted/30">
                        <ItensDoOrcamentoDoCliente
                          orcamentoId={o.id}
                          nivelDeVisao={nivelDeVisao}
                          canSeePrices={canSeePrices}
                          podeAnexar={podeAnexar && !(o.status === "convertido" || o.os_id)}
                          onAbrir={() => navigate({ to: "/orcamentos/$id", params: { id: o.id } })}
                          onAnexar={(item) => setAnexando({ orcamentoId: o.id, item })}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
      <DialogoDeLayouts
        item={anexando?.item ?? null}
        orcamentoId={anexando?.orcamentoId ?? ""}
        clienteId={clienteId}
        podeEditar={podeAnexar}
        onFechar={() => setAnexando(null)}
      />
    </Card>
  );
}

function ItensDoOrcamentoDoCliente({
  orcamentoId,
  nivelDeVisao,
  canSeePrices,
  podeAnexar,
  onAbrir,
  onAnexar,
}: {
  orcamentoId: string;
  nivelDeVisao: NivelDeVisao;
  canSeePrices: boolean;
  podeAnexar: boolean;
  onAbrir: () => void;
  onAnexar: (item: { id: string; descricao: string; numero: number }) => void;
}) {
  const { data: itens, isLoading } = useQuery({
    // Mesma chave da tela do orçamento: anexar a arte aqui atualiza lá e vice-versa.
    queryKey: ["orc-itens", orcamentoId, nivelDeVisao],
    queryFn: async () => {
      const { data, error } = await fromFinancialView("orcamento_itens", nivelDeVisao)
        .select("*")
        .eq("orcamento_id", orcamentoId)
        .order("ordem");
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
  if (isLoading) return <p className="py-2 text-sm text-muted-foreground">Carregando itens…</p>;
  if (!itens || itens.length === 0) {
    return (
      <p className="py-2 text-sm text-muted-foreground">
        Este orçamento não tem nenhum item.{" "}
        <button type="button" className="underline underline-offset-2" onClick={onAbrir}>
          Abrir e acrescentar
        </button>
      </p>
    );
  }
  return (
    <div className="space-y-2 py-1">
      <ul className="divide-y divide-border/60">
        {itens.map((it: any, i: number) => (
          <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <div className="min-w-0">
              <div className="font-medium">{it.descricao}</div>
              <div className="text-xs text-muted-foreground">
                {Number(it.quantidade).toLocaleString("pt-BR")} {it.unidade ?? "un"}
                {it.largura && it.altura ? ` · ${it.largura} × ${it.altura} m` : ""}
                {it.acabamento ? ` · ${it.acabamento}` : ""}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {canSeePrices && <span className="font-mono text-sm">R$ {Number(it.valor_total ?? 0).toFixed(2)}</span>}
              {podeAnexar && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onAnexar({ id: it.id, descricao: it.descricao, numero: i + 1 })}
                >
                  <Paperclip className="mr-1 h-3.5 w-3.5" />
                  Anexar arte
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Button type="button" size="sm" variant="ghost" onClick={onAbrir}>
        Abrir o orçamento
      </Button>
    </div>
  );
}

function PagamentosTab({ clienteId }: { clienteId: string }) {
  const { data = [] } = useQuery({
    queryKey: ["pag-cliente", clienteId],
    queryFn: async () =>
      (
        await supabase
          .from("pagamentos")
          .select("*, ordens_servico!inner(numero, titulo, cliente_id)")
          .eq("ordens_servico.cliente_id", clienteId)
      ).data ?? [],
  });
  return (
    <Card>
      <CardContent className="p-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>OS</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Sem pagamentos
                </TableCell>
              </TableRow>
            )}
            {data.map((p: any) => (
              <TableRow key={p.id}>
                <TableCell>#{p.ordens_servico?.numero}</TableCell>
                <TableCell className="whitespace-nowrap">{Number(p.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</TableCell>
                <TableCell>{formatarData(p.data_vencimento)}</TableCell>
                <TableCell>
                  <Badge variant={p.status === "pago" ? "default" : "outline"}>{p.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
