import { hojeBr } from "@/lib/hoje-br";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { SugestaoDeMaquina } from "@/components/produtos/sugestao-de-maquina";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BotaoAtivarProduto } from "@/components/produtos/botao-ativar-produto";
import { Switch } from "@/components/ui/switch";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Scissors,
  Plus,
  Search,
  Copy,
  Trash2,
  Pencil,
  FolderOpen,
  Upload,
  Download,
  MoreVertical,
  LayoutGrid,
  Rows3,
  Calculator,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { fromFinancialView } from "@/lib/supabase-financial-views";
import { GerenciadorDeAcabamentos } from "@/components/acabamentos/gerenciador-de-acabamentos";
import {
  CATEGORIAS,
  FAMILIAS,
  UNIDADES,
  TIPOS,
  type Produto,
  categoriaLabel,
  calcMarkup,
  margemStatus,
  formatBRL,
  parseCSV,
  toCSV,
} from "@/lib/produtos-catalogo";
import { FotoDoProduto } from "@/components/produtos/foto-do-produto";
import { fotoMudouNaTela } from "@/domain/catalogo/foto-do-produto";
import { AvisoSemFoto } from "@/components/produtos/aviso-sem-foto";
import { precisaDeFoto } from "@/domain/catalogo/sem-foto";
import { MiniaturaDoProduto } from "@/components/produtos/miniatura-do-produto";
import { ProdutoMateriaisEditor } from "@/components/produto-materiais-editor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { avisoDeMargem, textoDoPiso } from "@/domain/precos/texto-da-margem";
import { contaDoCadastro, numeroDaPlanilha, skuDaCopia, type CustoDeProducao } from "@/domain/catalogo/margem-do-cadastro";
import { useCustosDeProducao } from "@/components/produtos/use-custos-de-producao";
import { rotuloDaUnidade, simboloDaUnidade } from "@/domain/catalogo/familias-da-lista";
import { abasDoProduto, avisoDaFicha, sinalDoPreco, type AbaDoProduto } from "@/domain/catalogo/abas-do-produto";
import { ehUnidadeDeArea } from "@/domain/orcamentos/area";
import { mensagemErro } from "@/lib/erros";

import { DicaIcone } from "@/components/bex/Dica";
import { dicaCampo, dicaTela } from "@/lib/dicas";
import { percentual } from "@/lib/percentual";
import { Carregando } from "@/components/bex/Carregando";
import { NovoProdutoEmPassos } from "@/components/produtos/novo-produto-em-passos";
import { ModelosDoMercado } from "@/components/produtos/modelos-do-mercado";
import { EditarFamilias, FamiliasDaLista } from "@/components/produtos/familias-da-lista";
import { familiasDaLista, filtrarPorFamiliaDaLista } from "@/domain/catalogo/familias-da-lista";
import { NotaProntoParaIa, useLinhasParaNota } from "@/components/produtos/nota-pronto-para-ia";
import { AvisoDeFalhaDeConsulta } from "@/components/custos/aviso-de-falha-de-consulta";
import { entradaDaNota, notaDaPasta } from "@/domain/catalogo/pronto-para-ia";
import { AvisoDeValorNoTexto } from "@/components/custos/aviso-de-valor-no-texto";
import { erroDeGravacao } from "@/lib/gravacao";
export const Route = createFileRoute("/_authenticated/produtos")({
  head: () => ({ meta: [{ title: "Produtos & Serviços — BEX PRINT OS" }] }),
  component: ProdutosPage,
});

type FormState = {
  id?: string;
  sku: string;
  familia: string;
  nome: string;
  descricao: string;
  categoria: string;
  tipo: "produto" | "servico";
  unidade: string;
  custo_medio: string;
  preco_base: string;
  margem_minima: string;
  area_minima_cobrada: string;
  tempo_producao_min: string;
  maquina_padrao_id: string;
  material_principal_id: string;
  observacoes_internas: string;
  imagem_url: string;
  /** A foto que o produto tinha quando a janela abriu: só se mudar é que o Salvar grava a foto (o lote pode ter gravado outra no meio). */
  imagem_url_aberta: string;
  ativo: boolean;
  /** O custo do cadastro quando a janela abriu, para a margem acompanhar a digitação. */
  custo_aberto?: string;
  /** Cópia: o produto de onde a ficha vem. */
  duplicado_de?: string;
};

const emptyForm: FormState = {
  sku: "",
  familia: "",
  nome: "",
  descricao: "",
  categoria: "outros",
  tipo: "produto",
  unidade: "un",
  custo_medio: "0",
  preco_base: "0",
  margem_minima: "40",
  area_minima_cobrada: "",
  tempo_producao_min: "",
  maquina_padrao_id: "",
  material_principal_id: "",
  observacoes_internas: "",
  imagem_url: "",
  imagem_url_aberta: "",
  ativo: true,
};

function ProdutosPage() {
  const qc = useQueryClient();
  const { canSeeFinancials, canSeePrices, nivelDeVisao, hasRole } = useAuth();
  const isAdmin = hasRole("admin") || hasRole("gestor");

  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [mostrarInativos, setMostrarInativos] = useState(false);
  const [view, setView] = useState<"tabela" | "grid">("tabela");

  const [open, setOpen] = useState(false);
  const [passosAberto, setPassosAberto] = useState(false);
  const [modelosAberto, setModelosAberto] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState<Produto | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [acabamentosAberto, setAcabamentosAberto] = useState(false);
  // A família escolhida na coluna da esquerda, como no Custeio do Holdprint; nulo é todas.
  const [familiaEscolhida, setFamiliaEscolhida] = useState<string | null>(null);
  const [familiasAberto, setFamiliasAberto] = useState(false);

  const { data: produtos = [], isLoading } = useQuery({
    queryKey: ["produtos", nivelDeVisao],
    queryFn: async () => {
      // produtos tem SELECT de tabela revogado: select("*") na base falhava com
      // "permission denied" e a lista não carregava. Preço e custo saem da view
      // do nível de visão, sobre o espelho produto_precos: financeiro traz
      // custo e preço, comercial só preço, operacional nenhum dos dois.
      // select("*") de propósito — pedir coluna que a view não tem derruba a
      // consulta inteira e a tela fica em branco.
      const { data, error } = await fromFinancialView("produtos", nivelDeVisao)
        .select("*")
        .order("nome");
      if (error) throw error;
      return (data ?? []) as unknown as Produto[];
    },
  });

  // A família mora na tabela; as views produtos_* não a trazem (recriá-las descartaria o
  // security_invoker). Staff lê a tabela por RLS; falha aqui só deixa o campo vazio.
  const familias = useQuery({
    queryKey: ["produtos", "familias"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("produtos").select("id, familia");
      if (error) throw error;
      return new Map<string, string>(((data ?? []) as Array<{ id: string; familia: string | null }>).filter((r) => r.familia).map((r) => [r.id, r.familia as string]));
    },
  });
  const familiaDe = familias.data ?? new Map<string, string>();

  /**
   * Quais produtos têm receita de material.
   *
   * Sem receita, `gerar_materiais_previstos_os` não tem o que explodir: a OS
   * nasce sem material previsto, sem reserva e sem baixa — e o custo real fica
   * zero, o que fazia o resultado da OS anunciar margem de 100%. É o primeiro
   * elo da corrente do custo, e ele falhava em silêncio: nada na tela dizia
   * que o produto estava pela metade.
   */
  const { data: comReceita = new Set<string>() } = useQuery({
    queryKey: ["produtos-com-receita"],
    queryFn: async () => {
      const { data, error } = await supabase.from("produto_materiais").select("produto_id");
      if (error) throw error;
      return new Set((data ?? []).map((r: { produto_id: string }) => r.produto_id));
    },
  });

  /** Serviço é feito de tempo: sem material é o normal, e avisar disso escondia os produtos que faltam de verdade. */
  const faltaReceita = (p: Produto) => p.ativo && p.tipo !== "servico" && !comReceita.has(p.id);
  const semReceita = produtos.filter(faltaReceita);

  /**
   * Quais produtos têm receita apontando para material SEM custo cadastrado.
   *
   * Aqui a receita existe — o que falta é o preço de compra do material. A soma
   * da ficha trata material sem custo como zero, então o recálculo daria um
   * custo menor que a verdade. O banco agora se recusa a gravar essa conta
   * (`recalcular_custo_produto` volta sem mexer), e o custo digitado à mão fica
   * de pé. Isso salva o número, mas deixa o produto num limbo silencioso: por
   * isso o aviso aqui, nomeando o material que resolve.
   *
   * A função só devolve linhas para quem pode ver custo; para os demais volta
   * vazia, e o aviso simplesmente não aparece.
   */
  const { data: custoIncompleto = [] } = useQuery({
    queryKey: ["produtos-custo-incompleto"],
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("produtos_com_custo_incompleto");
      if (error) throw error;
      return (data ?? []) as {
        produto_id: string;
        produto: string;
        materiais_sem_custo: string;
      }[];
    },
  });

  const faltaCusto = useMemo(
    () => new Map(custoIncompleto.map((r) => [r.produto_id, r.materiais_sem_custo])),
    [custoIncompleto],
  );

  /** Os materiais a cadastrar, sem repetir — é a lista de tarefas do aviso. */
  const materiaisSemCusto = useMemo(
    () => [...new Set(custoIncompleto.flatMap((r) => r.materiais_sem_custo.split(", ")))].sort(),
    [custoIncompleto],
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return filtrarPorFamiliaDaLista(produtos, familiaDe, familiaEscolhida).filter((p) => {
      if (!mostrarInativos && !p.ativo) return false;
      if (filtroCategoria !== "todas" && p.categoria !== filtroCategoria) return false;
      if (filtroTipo !== "todos" && p.tipo !== filtroTipo) return false;
      if (!q) return true;
      return (
        p.nome.toLowerCase().includes(q) ||
        (p.sku ?? "").toLowerCase().includes(q) ||
        (familiaDe.get(p.id) ?? "").toLowerCase().includes(q) ||
        (p.descricao ?? "").toLowerCase().includes(q)
      );
    });
  }, [produtos, busca, filtroCategoria, filtroTipo, mostrarInativos, familiaDe, familiaEscolhida]);

  const familiasDaTela = useMemo(
    () => familiasDaLista(produtos, familiaDe, { mostrarInativos }),
    [produtos, familiaDe, mostrarInativos],
  );

  // "Pronto para a IA": a nota de cada pasta, pelas tabelas satélites (fase 6 do plano de 02/11).
  const linhasParaNota = useLinhasParaNota();
  // Sem as fichas lidas a nota é traço, nunca 0: falha de leitura não pode parecer produto vazio.
  const notaDe = (p: Produto) =>
    linhasParaNota.data
      ? notaDaPasta(entradaDaNota(p, familiaDe.get(p.id), linhasParaNota.data))
      : null;

  const { data: custosDeProducao } = useCustosDeProducao(canSeeFinancials);
  const contaDe = (p: Produto) => {
    const material = Number(p.custo_medio) || 0;
    return contaDoCadastro({
      producao: custosDeProducao?.get(p.id),
      materialNaTela: material,
      materialNoBanco: material,
      preco: Number(p.preco_base ?? 0),
      margemMinima: Number(p.margem_minima) || 0,
    });
  };

  const stats = useMemo(() => {
    const total = produtos.length;
    const ativos = produtos.filter((p) => p.ativo).length;
    // Só os ativos com custo de produção: inativo e produto sem custo puxavam a média para cima.
    const margens = produtos
      .filter((p) => p.ativo)
      .map((p) => {
        const material = Number(p.custo_medio) || 0;
        const c = contaDoCadastro({
          producao: custosDeProducao?.get(p.id),
          materialNaTela: material,
          materialNoBanco: material,
          preco: Number(p.preco_base ?? 0),
          margemMinima: 0,
        });
        return c.custo > 0 ? c.margem : null;
      })
      .filter((m): m is number => m !== null);
    const mediaMargem = margens.length
      ? margens.reduce((a, b) => a + b, 0) / margens.length
      : 0;
    return { total, ativos, mediaMargem };
  }, [produtos, custosDeProducao]);

  const upsert = useMutation({
    mutationFn: async (f: FormState) => {
      const payload = {
        sku: f.sku.trim() || null,
        familia: f.familia.trim() || null,
        nome: f.nome.trim(),
        descricao: f.descricao.trim() || null,
        categoria: f.categoria,
        tipo: f.tipo,
        unidade: f.unidade,
        custo_medio: canSeeFinancials ? Number(f.custo_medio) || 0 : undefined,
        // Preço de venda só vai no payload para quem o vê (canSeePrices): quem
        // entra pela view operacional carrega "0" no form e gravaria R$ 0 por
        // cima do preço real.
        preco_base: canSeePrices ? Number(f.preco_base) || 0 : undefined,
        margem_minima: canSeeFinancials ? Number(f.margem_minima) || 0 : undefined,
        // vazio = sem mínimo; nunca grava 0, que o CHECK recusa e que
        // significaria coisa diferente de "não cobrar mínimo"
        area_minima_cobrada: canSeeFinancials
          ? (Number(String(f.area_minima_cobrada).replace(",", ".")) || null)
          : undefined,
        tempo_producao_min: f.tempo_producao_min
          ? Number(f.tempo_producao_min)
          : null,
        // Em qual equipamento a peça é feita e de que material. Os dois campos
        // existiam na tabela e NÃO existiam nesta tela — por isso estavam em
        // 0 de 31 e 9 de 31. Não dava para preencher nem querendo.
        maquina_padrao_id: f.maquina_padrao_id || null,
        material_principal_id: f.material_principal_id || null,
        observacoes_internas: f.observacoes_internas.trim() || null,
        imagem_url: f.imagem_url.trim() || null,
        ativo: f.ativo,
      };
      // Foto: ao editar, só vai no Salvar se mudou desde que a janela abriu. Se o lote de fotos (ou outra
      // pessoa) gravou uma foto no meio tempo, o formulário velho não pode apagá-la com o valor de antes.
      if (f.id && !fotoMudouNaTela(f.imagem_url, f.imagem_url_aberta)) {
        delete (payload as Record<string, unknown>).imagem_url;
      }
      // Strip undefined so we don't overwrite preço/custo/margem when vendedor edits
      Object.keys(payload).forEach(
        (k) =>
          (payload as Record<string, unknown>)[k] === undefined &&
          delete (payload as Record<string, unknown>)[k],
      );
      if (f.id) {
        const error = erroDeGravacao(await supabase
          .from("produtos")
          .update(payload as never)
          .eq("id", f.id)
          .select("id"));
        if (error) throw error;
      } else {
        const { data: novo, error } = await supabase
          .from("produtos")
          .insert(payload as never)
          .select("id")
          .single();
        if (error) throw error;
        if (f.duplicado_de) {
          // Sem isto a cópia nascia só com nome e preço: sem material, a OS dela não baixava estoque.
          const copia = await (supabase.rpc as any)("copiar_pasta_do_produto", {
            p_origem: f.duplicado_de,
            p_destino: (novo as { id: string }).id,
          });
          if (copia.error)
            toast.warning("O produto foi criado, mas a ficha não foi copiada. Preencha a ficha na pasta dele.");
        }
      }
    },
    onSuccess: () => {
      toast.success(form.id ? "Produto atualizado" : "Produto cadastrado");
      qc.invalidateQueries({ queryKey: ["produtos"] });
      qc.invalidateQueries({ queryKey: ["produtos-com-receita"] });
      qc.invalidateQueries({ queryKey: ["custo-de-producao"] });
      setOpen(false);
      setForm(emptyForm);
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  const remover = useMutation({
    mutationFn: async (p: Produto) => {
      const error = erroDeGravacao(await supabase.from("produtos").delete().eq("id", p.id).select("id"));
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Produto excluído");
      qc.invalidateQueries({ queryKey: ["produtos"] });
      setConfirmDelete(null);
    },
    onError: (e: Error) =>
      toast.error(
        e.message.includes("violates foreign key")
          ? "Produto em uso em OS/orçamentos. Desative em vez de excluir."
          : e.message,
      ),
  });

  function abrirNovo() {
    setForm(emptyForm);
    setOpen(true);
  }
  function abrirEdicao(p: Produto) {
    setForm({
      id: p.id,
      sku: p.sku ?? "",
      familia: familiaDe.get(p.id) ?? "",
      nome: p.nome,
      descricao: p.descricao ?? "",
      categoria: p.categoria,
      tipo: p.tipo,
      unidade: p.unidade,
      custo_medio: String(p.custo_medio ?? 0),
      preco_base: String(p.preco_base ?? 0),
      margem_minima: String(p.margem_minima ?? 0),
      area_minima_cobrada: p.area_minima_cobrada ? String(p.area_minima_cobrada) : "",
      maquina_padrao_id: p.maquina_padrao_id ?? "",
      material_principal_id: p.material_principal_id ?? "",
      tempo_producao_min: p.tempo_producao_min ? String(p.tempo_producao_min) : "",
      observacoes_internas: p.observacoes_internas ?? "",
      imagem_url: p.imagem_url ?? "",
      imagem_url_aberta: p.imagem_url ?? "",
      ativo: p.ativo,
      custo_aberto: String(p.custo_medio ?? 0),
    });
    setOpen(true);
  }
  function duplicar(p: Produto) {
    setForm({
      sku: skuDaCopia(p.sku, produtos.map((x) => x.sku)),
      familia: familiaDe.get(p.id) ?? "",
      nome: `${p.nome} (cópia)`,
      descricao: p.descricao ?? "",
      categoria: p.categoria,
      tipo: p.tipo,
      unidade: p.unidade,
      custo_medio: String(p.custo_medio ?? 0),
      preco_base: String(p.preco_base ?? 0),
      margem_minima: String(p.margem_minima ?? 0),
      area_minima_cobrada: p.area_minima_cobrada ? String(p.area_minima_cobrada) : "",
      maquina_padrao_id: p.maquina_padrao_id ?? "",
      material_principal_id: p.material_principal_id ?? "",
      tempo_producao_min: p.tempo_producao_min ? String(p.tempo_producao_min) : "",
      observacoes_internas: p.observacoes_internas ?? "",
      imagem_url: p.imagem_url ?? "",
      imagem_url_aberta: "",
      ativo: true,
      custo_aberto: String(p.custo_medio ?? 0),
      duplicado_de: p.id,
    });
    setOpen(true);
  }

  function exportar() {
    const csv = toCSV(filtrados);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `catalogo-produtos-${hojeBr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Produtos & Serviços</h1>
            <DicaIcone texto={dicaTela("/produtos")} rotulo="Produtos e Serviços" lado="bottom" className="h-5 w-5" />
          </div>
          <p className="text-muted-foreground">
            Catálogo da gráfica — base para orçamentos, OS e estoque
          </p>
          <AvisoSemFoto produtos={produtos} />
          {semReceita.length > 0 && (
            <div className="mt-2 flex items-start gap-2 rounded border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 px-3 py-2 text-xs text-[color:var(--bex-amber)] max-w-xl">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>{semReceita.length}</strong> de {produtos.filter((p) => p.ativo && p.tipo !== "servico").length}{" "}
                produtos ativos não têm receita de material. Sem ela a OS nasce sem material
                previsto, o estoque não baixa e o custo real da OS fica zero — o resultado passa a
                mostrar lucro que não existe.
              </span>
            </div>
          )}
          {faltaCusto.size > 0 && (
            <div className="mt-2 flex items-start gap-2 rounded border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 px-3 py-2 text-xs text-[color:var(--bex-amber)] max-w-xl">
              <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>{faltaCusto.size}</strong>{" "}
                {faltaCusto.size === 1 ? "produto tem receita" : "produtos têm receita"} apontando
                para material sem custo de compra:{" "}
                <strong>{materiaisSemCusto.join(", ")}</strong>. Enquanto o custo do material não
                for cadastrado, o custo desses produtos <strong>não é recalculado</strong> — vale o
                valor digitado à mão, e a margem, o piso de preço e o preço do parceiro ficam
                apoiados nele.{" "}
                <Link to="/materiais" className="underline underline-offset-2 hover:opacity-80">
                  Cadastrar o custo em Materiais
                </Link>
                .
              </span>
            </div>
          )}
        </div>
        {/* Como no Custeio do Holdprint: dois botões à vista; o resto fica em "Mais". */}
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => setFamiliasAberto(true)}>
              <Pencil className="h-4 w-4 mr-2" />
              Editar famílias
            </Button>
          )}
          <Button onClick={() => (canSeeFinancials ? setPassosAberto(true) : abrirNovo())}>
            <Plus className="h-4 w-4 mr-2" />
            Inserir produto
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" aria-label="Mais ações do catálogo">
                <MoreVertical className="h-4 w-4 mr-2" />
                Mais
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setAcabamentosAberto(true)}>
                <Scissors className="h-4 w-4 mr-2" />
                Acabamentos
              </DropdownMenuItem>
              {canSeeFinancials && (
                <DropdownMenuItem onClick={abrirNovo}>
                  <Plus className="h-4 w-4 mr-2" />
                  Cadastro completo
                </DropdownMenuItem>
              )}
              {isAdmin && (
                <DropdownMenuItem onClick={() => setModelosAberto(true)}>
                  <FolderOpen className="h-4 w-4 mr-2" />
                  Modelos do mercado
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setImportOpen(true)}>
                <Upload className="h-4 w-4 mr-2" />
                Importar CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={exportar}>
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Os números do catálogo numa linha: os três cartões tomavam a altura de uma família inteira. */}
      <p className="text-sm text-muted-foreground" data-testid="numeros-do-catalogo">
        {stats.total} {stats.total === 1 ? "item" : "itens"}, {stats.ativos} ativos,{" "}
        {new Set(produtos.filter((p) => p.ativo).map((p) => p.categoria)).size} categorias
        {canSeeFinancials && `, margem média ${percentual(stats.mediaMargem)}`}.
      </p>

      <div className="grid gap-4 md:grid-cols-[232px_minmax(0,1fr)]">
        <FamiliasDaLista
          familias={familiasDaTela}
          escolhida={familiaEscolhida}
          total={produtos.filter((p) => mostrarInativos || p.ativo).length}
          aoEscolher={setFamiliaEscolhida}
        />
        <div className="min-w-0 space-y-4">
      {/* Filtros */}
      <Card>
        <CardContent className="p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Buscar por nome, SKU ou descrição"
              className="pl-9"
              placeholder="Buscar por nome, SKU ou descrição…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
            <SelectTrigger aria-label="Filtrar por categoria" className="w-[220px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas categorias</SelectItem>
              {CATEGORIAS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filtroTipo} onValueChange={setFiltroTipo}>
            <SelectTrigger aria-label="Filtrar por tipo" className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Produto e serviço</SelectItem>
              <SelectItem value="produto">Produtos</SelectItem>
              <SelectItem value="servico">Serviços</SelectItem>
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={mostrarInativos} onCheckedChange={setMostrarInativos} />
            Mostrar inativos ({produtos.filter((p) => !p.ativo).length})
          </label>
          <div className="ml-auto flex border rounded-md">
            <Button
              variant={view === "tabela" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("tabela")}
              aria-label="Ver em tabela"
              aria-pressed={view === "tabela"}
            >
              <Rows3 className="h-4 w-4" />
            </Button>
            <Button
              variant={view === "grid" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("grid")}
              aria-label="Ver em cartões"
              aria-pressed={view === "grid"}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* A sugestão fica ANTES da lista: quem abre esta tela precisa ver que o
          vínculo falta antes de rolar 31 cartões procurando. */}
      <SugestaoDeMaquina produtos={produtos as any} />

      {linhasParaNota.isError && (
        <AvisoDeFalhaDeConsulta
          o_que="as fichas das pastas, e por isso a nota Pronto para a IA aparece com traço"
          erro={linhasParaNota.error}
          carregando={linhasParaNota.isFetching}
          aoTentarDeNovo={() => void linhasParaNota.refetch()}
        />
      )}

      {/* Lista */}
      {isLoading ? (
        <Card>
          <CardContent className="p-4"><Carregando /></CardContent>
        </Card>
      ) : filtrados.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground">
            Nenhum item encontrado com os filtros atuais
          </CardContent>
        </Card>
      ) : view === "tabela" ? (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Categoria</TableHead>
                  <TableHead className="text-center">Un</TableHead>
                  <TableHead>Pronto para a IA</TableHead>
                  {canSeeFinancials && (
                    <TableHead className="text-right">Custo</TableHead>
                  )}
                  {canSeePrices && (
                    <TableHead className="text-right">Preço</TableHead>
                  )}
                  {canSeeFinancials && (
                    <TableHead className="text-right">Margem</TableHead>
                  )}
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[40px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtrados.map((p) => {
                  const { margem } = contaDe(p);
                  const status = margemStatus(margem, Number(p.margem_minima));
                  return (
                    <TableRow key={p.id} className={!p.ativo ? "opacity-50" : ""}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                        <MiniaturaDoProduto url={p.imagem_url} />
                        <div className="min-w-0">
                        {/* O nome abre a pasta do produto (as abas do Holdprint); a janela antiga é a "Edição rápida" do ⋮. */}
                        <Link to="/produtos/$id" params={{ id: p.id }} className="text-left font-medium hover:underline">
                          {p.nome}
                        </Link>
                        <div className="text-xs text-muted-foreground flex gap-2">
                          {p.sku && <span className="font-mono">{p.sku}</span>}
                          {p.tipo === "servico" && <Badge variant="outline" className="text-xs h-5">serviço</Badge>}
                          {precisaDeFoto(p) && <Badge variant="outline" className="h-6 border-[color:var(--bex-amber)] text-sm text-[color:var(--bex-amber)]" data-testid="marca-sem-foto-linha">Sem foto</Badge>}
                          {faltaReceita(p) && (
                            <Badge
                              variant="outline"
                              className="h-5 border-[color:var(--bex-amber)]/50 text-xs text-[color:var(--bex-amber)]"
                            >
                              sem receita
                            </Badge>
                          )}
                          {faltaReceita(p) && (
                            <DicaIcone
                              texto="Sem receita de material: a OS deste produto nasce sem previsão, sem baixa de estoque e sem custo real."
                              rotulo="Sem receita"
                            />
                          )}
                          {p.ativo && faltaCusto.has(p.id) && (
                            <Badge
                              variant="outline"
                              className="h-5 border-[color:var(--bex-amber)]/50 text-xs text-[color:var(--bex-amber)]"
                            >
                              material sem custo
                            </Badge>
                          )}
                          {p.ativo && faltaCusto.has(p.id) && (
                            <DicaIcone
                              texto={`Material sem custo de compra na receita: ${faltaCusto.get(p.id)}. O custo deste produto não é recalculado enquanto isso — o valor ao lado é o digitado à mão, não a soma da ficha.`}
                              rotulo="Material sem custo"
                            />
                          )}
                        </div>
                        </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-sm 2xl:table-cell">
                        {categoriaLabel(p.categoria)}
                      </TableCell>
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {simboloDaUnidade(p.unidade)}
                      </TableCell>
                      <TableCell>
                        <NotaProntoParaIa nota={notaDe(p)} produtoId={p.id} calculando={linhasParaNota.isPending} />
                      </TableCell>
                      {canSeeFinancials && (
                        <TableCell className="whitespace-nowrap text-right font-mono text-sm">
                          {formatBRL(custosDeProducao?.get(p.id)?.custo ?? Number(p.custo_medio))}
                          {(custosDeProducao?.get(p.id)?.custo ?? 0) - Number(p.custo_medio) > 0.005 && (
                            <div className="font-sans text-xs text-muted-foreground">
                              material {formatBRL(Number(p.custo_medio))}
                            </div>
                          )}
                        </TableCell>
                      )}
                      {canSeePrices && (
                        <TableCell className="whitespace-nowrap text-right font-mono">
                          {formatBRL(Number(p.preco_base))}
                        </TableCell>
                      )}
                      {canSeeFinancials && (
                        <TableCell className="text-right">
                          <MargemBadge status={status} margem={margem} />
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={p.ativo ? "default" : "secondary"}>
                            {p.ativo ? "Ativo" : "Inativo"}
                          </Badge>
                          {isAdmin && <BotaoAtivarProduto produto={p} />}
                        </div>
                      </TableCell>
                      <TableCell>
                        <RowActions
                          produto={p}
                          isAdmin={isAdmin}
                          onEdit={abrirEdicao}
                          onDuplicar={duplicar}
                          onDelete={(x) => setConfirmDelete(x)}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtrados.map((p) => {
            const { margem } = contaDe(p);
            const status = margemStatus(margem, Number(p.margem_minima));
            return (
              <Card key={p.id} className={!p.ativo ? "opacity-60" : ""}>
                <CardContent className="p-4 space-y-3">
                  <MiniaturaDoProduto url={p.imagem_url} className="aspect-square h-auto w-full" />
                  <div className="flex justify-between items-start">
                    <div>
                      <Link
                        to="/produtos/$id"
                        params={{ id: p.id }}
                        className="text-left font-medium leading-tight hover:underline"
                      >
                        {p.nome}
                      </Link>
                      {p.sku && (
                        <div className="text-xs text-muted-foreground font-mono">
                          {p.sku}
                        </div>
                      )}
                    </div>
                    <RowActions
                      produto={p}
                      isAdmin={isAdmin}
                      onEdit={abrirEdicao}
                      onDuplicar={duplicar}
                      onDelete={(x) => setConfirmDelete(x)}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {categoriaLabel(p.categoria)}
                    </Badge>
                    {!p.ativo && <Badge variant="secondary">Inativo</Badge>}
                    {isAdmin && <BotaoAtivarProduto produto={p} />}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>Pronto para a IA</span>
                    <NotaProntoParaIa nota={notaDe(p)} produtoId={p.id} compacta calculando={linhasParaNota.isPending} />
                  </div>
                  {canSeePrices && (
                    <div className="flex justify-between items-end pt-2 border-t">
                      <div>
                        <div className="text-xs text-muted-foreground">Preço / {simboloDaUnidade(p.unidade)}</div>
                        <div className="font-mono font-semibold">
                          {formatBRL(Number(p.preco_base))}
                        </div>
                      </div>
                      {canSeeFinancials && <MargemBadge status={status} margem={margem} />}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
        </div>
      </div>

      <EditarFamilias
        aberto={familiasAberto}
        aoFechar={() => setFamiliasAberto(false)}
        familias={familiasDaTela}
      />
      <ModelosDoMercado
        aberto={modelosAberto}
        aoFechar={() => setModelosAberto(false)}
        produtos={produtos}
        aoTrazer={(produtoId) => {
          setModelosAberto(false);
          void (async () => {
            const { data } = await fromFinancialView("produtos", nivelDeVisao).select("*").eq("id", produtoId).maybeSingle();
            if (data) abrirEdicao(data as unknown as Produto);
          })();
        }}
      />
      <NovoProdutoEmPassos
        aberto={passosAberto}
        onFechar={() => setPassosAberto(false)}
        onAbrirCadastroCompleto={abrirNovo}
      />
      <ProdutoFormDialog
        open={open}
        onOpenChange={setOpen}
        form={form}
        setForm={setForm}
        canSeeFinancials={canSeeFinancials}
        producao={custosDeProducao?.get(form.id ?? form.duplicado_de ?? "")}
        custoVemDaFicha={
          comReceita.has(form.id ?? form.duplicado_de ?? "") && !faltaCusto.has(form.id ?? form.duplicado_de ?? "")
        }
        familiasEmUso={[...familiaDe.values()]}
        onSubmit={() => upsert.mutate(form)}
        saving={upsert.isPending}
      />

      <GerenciadorDeAcabamentos aberto={acabamentosAberto} aoFechar={() => setAcabamentosAberto(false)} />

      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onDone={() => {
          qc.invalidateQueries({ queryKey: ["produtos"] });
          setImportOpen(false);
        }}
      />

      <AlertDialog
        open={!!confirmDelete}
        onOpenChange={(o) => !o && setConfirmDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{confirmDelete?.nome}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é permanente. Se o produto já foi usado em OS ou orçamentos,
              o histórico será afetado — prefira desativar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => confirmDelete && remover.mutate(confirmDelete)}
            >
              Excluir definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MargemBadge({
  status,
  margem,
}: {
  status: "ok" | "alerta" | "ruim" | "vazio";
  margem: number | null;
}) {
  if (status === "vazio") return <span className="text-muted-foreground text-xs">—</span>;
  const cls =
    status === "ok"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
      : status === "alerta"
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
        : "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30";
  return (
    <Badge variant="outline" className={`font-mono ${cls}`}>
      {percentual(margem!)}
    </Badge>
  );
}

function RowActions({
  produto,
  isAdmin,
  onEdit,
  onDuplicar,
  onDelete,
}: {
  produto: Produto;
  isAdmin: boolean;
  onEdit: (p: Produto) => void;
  onDuplicar: (p: Produto) => void;
  onDelete: (p: Produto) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Ações de ${produto.nome}`}>
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/produtos/$id" params={{ id: produto.id }}>
            <FolderOpen className="h-4 w-4 mr-2" />
            Abrir a pasta
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(produto)}>
          <Pencil className="h-4 w-4 mr-2" />
          Edição rápida
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onDuplicar(produto)}>
          <Copy className="h-4 w-4 mr-2" />
          Duplicar
        </DropdownMenuItem>
        {isAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => onDelete(produto)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ProdutoFormDialog({
  open,
  onOpenChange,
  form,
  setForm,
  canSeeFinancials,
  producao,
  custoVemDaFicha,
  familiasEmUso,
  onSubmit,
  saving,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  form: FormState;
  /** O setter de verdade: a foto gerada chega depois de até um minuto e atualiza o formulário de AGORA, não o do clique. */
  setForm: Dispatch<SetStateAction<FormState>>;
  canSeeFinancials: boolean;
  producao: CustoDeProducao | undefined;
  /** Ficha de material completa: o banco soma a ficha e não aceita custo digitado. */
  custoVemDaFicha: boolean;
  familiasEmUso: string[];
  onSubmit: () => void;
  saving: boolean;
}) {
  /**
   * Máquinas e materiais para o cadastro do produto.
   *
   * `produtos.maquina_padrao_id` estava em 0 de 31 e `material_principal_id` em
   * 9 de 31 — e a razão não era desleixo de cadastro: os dois campos NÃO
   * existiam nesta tela. Não dava para preencher nem querendo.
   *
   * Com eles preenchidos, o orçamento para de pedir a largura da bobina a cada
   * item (vem da máquina) e a agenda passa a saber onde a peça cabe.
   */
  const { data: maquinas = [] } = useQuery({
    queryKey: ["maquinas-para-produto"],
    queryFn: async () => {
      const { data } = await supabase
        .from("maquinas")
        .select("id, nome")
        .eq("ativa", true)
        .order("nome");
      return data ?? [];
    },
  });

  const { data: materiais = [] } = useQuery({
    queryKey: ["materiais-para-produto"],
    queryFn: async () => {
      const { data } = await supabase
        .from("materiais")
        .select("id, nome, unidade")
        .order("nome");
      return data ?? [];
    },
  });

  const custo = Number(form.custo_medio) || 0;
  const preco = Number(form.preco_base) || 0;
  const minima = Number(form.margem_minima) || 0;
  const conta = contaDoCadastro({
    producao,
    materialNaTela: custo,
    materialNoBanco: Number(form.custo_aberto ?? form.custo_medio) || 0,
    preco,
    margemMinima: minima,
  });
  const { margem } = conta;
  const markup = calcMarkup(conta.custo, preco);
  const piso = textoDoPiso(conta.piso, minima);
  const status = margemStatus(margem, minima);
  const sinal = canSeeFinancials ? sinalDoPreco(status) : null;

  // Abre sempre em "Dados": cada abertura é um item, não a continuação do anterior.
  const abas = abasDoProduto({ canSeeFinancials });
  const [aba, setAba] = useState<AbaDoProduto>("dados");
  useEffect(() => {
    if (open) setAba("dados");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{form.id ? "Editar item" : "Novo item do catálogo"}</DialogTitle>
          <DialogDescription>
            Produto físico ou serviço. Campos comerciais ficam ocultos para quem
            não tem acesso financeiro.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={aba} onValueChange={(v) => setAba(v as AbaDoProduto)}>
          <TabsList className={`grid h-auto w-full ${abas.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {abas.map((a) => (
              <TabsTrigger key={a.id} value={a.id} className="min-h-11 gap-1.5 md:min-h-8">
                {a.titulo}
                {a.id === "preco" && sinal && (
                  <span
                    className={`h-2 w-2 rounded-full ${sinal === "ruim" ? "bg-destructive" : "bg-warning"}`}
                    aria-label={sinal === "ruim" ? "margem abaixo do mínimo" : "margem perto do mínimo"}
                  />
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Dados: o que é o item. */}
          <TabsContent value="dados" className="space-y-3 pt-2">
            <div className="grid grid-cols-3 items-end gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="produto-12-nome" className="flex items-center gap-1.5">Nome *<DicaIcone texto={dicaCampo("/produtos", "Nome *")} rotulo="Nome *" /></Label>
                <Input id="produto-12-nome"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Banner lona 440g"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="produto-11-sku" className="flex items-center gap-1.5">SKU<DicaIcone texto={dicaCampo("/produtos", "SKU")} rotulo="SKU" /></Label>
                <Input id="produto-11-sku"
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  placeholder="IGF-LONA-440"
                  className="font-mono"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="produto-10-familia" className="flex items-center gap-1.5">Família</Label>
              <Input id="produto-10-familia"
                value={form.familia}
                onChange={(e) => setForm({ ...form, familia: e.target.value })}
                placeholder="Lonas frontlight"
                list="familias-do-catalogo"
              />
              <datalist id="familias-do-catalogo">
                {[...new Set([...FAMILIAS, ...familiasEmUso])].map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
              <p className="text-xs text-muted-foreground">Agrupa produtos parecidos dentro da categoria (ex.: Lonas frontlight, Adesivos perfurados).</p>
            </div>
            <div className="grid grid-cols-3 items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="produto-9-categoria" className="flex items-center gap-1.5">Categoria<DicaIcone texto={dicaCampo("/produtos", "Categoria")} rotulo="Categoria" /></Label>
                <Select
                  value={form.categoria}
                  onValueChange={(v) => setForm({ ...form, categoria: v })}
                >
                  <SelectTrigger id="produto-9-categoria">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIAS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="produto-8-tipo" className="flex items-center gap-1.5">Tipo<DicaIcone texto={dicaCampo("/produtos", "Tipo")} rotulo="Tipo" /></Label>
                <Select
                  value={form.tipo}
                  onValueChange={(v: "produto" | "servico") =>
                    setForm({ ...form, tipo: v })
                  }
                >
                  <SelectTrigger id="produto-8-tipo">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="produto-7-unidade" className="flex items-center gap-1.5">Unidade<DicaIcone texto={dicaCampo("/produtos", "Unidade")} rotulo="Unidade" /></Label>
                <Select
                  value={form.unidade}
                  onValueChange={(v) => setForm({ ...form, unidade: v })}
                >
                  <SelectTrigger id="produto-7-unidade">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[...new Set([...UNIDADES, form.unidade])].filter(Boolean).map((u) => (
                      <SelectItem key={u} value={u}>
                        {rotuloDaUnidade(u)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Foto</Label>
              <FotoDoProduto
                valor={form.imagem_url}
                // Funcional: a foto enviada chega depois, e o formulário já pode ter mudado.
                onChange={(url) => setForm((f) => ({ ...f, imagem_url: url }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="produto-6-descricao" className="flex items-center gap-1.5">Descrição<DicaIcone texto={dicaCampo("/produtos", "Descrição")} rotulo="Descrição" /></Label>
              <Textarea id="produto-6-descricao"
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                placeholder="Detalhes técnicos visíveis no orçamento"
                rows={2}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.ativo} onCheckedChange={(v) => setForm({ ...form, ativo: v })} />
              Item ativo no catálogo
            </label>
          </TabsContent>

          {/* Preço: quanto custa e quanto cobrar. Só para quem vê o financeiro. */}
          {canSeeFinancials && (
            <TabsContent value="preco" className="space-y-3 pt-2">
              <div className="grid grid-cols-3 items-end gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="produto-5-custo-medio-r">
                    {custoVemDaFicha ? "Material, soma da ficha" : "Custo do cadastro"} (R$/{form.unidade})
                  </Label>
                  <Input id="produto-5-custo-medio-r"
                    type="number"
                    step="0.01"
                    value={form.custo_medio}
                    disabled={custoVemDaFicha}
                    onChange={(e) =>
                      setForm({ ...form, custo_medio: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="produto-4-preco-de-venda-r">Preço de venda (R$/{form.unidade})</Label>
                  <Input id="produto-4-preco-de-venda-r"
                    type="number"
                    step="0.01"
                    value={form.preco_base}
                    onChange={(e) =>
                      setForm({ ...form, preco_base: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="produto-3-margem-minima" className="flex items-center gap-1.5">Margem mínima (%)<DicaIcone texto={dicaCampo("/produtos", "Margem mínima (%)")} rotulo="Margem mínima (%)" /></Label>
                  <Input id="produto-3-margem-minima"
                    type="number"
                    step="0.1"
                    value={form.margem_minima}
                    onChange={(e) =>
                      setForm({ ...form, margem_minima: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Só faz sentido em produto vendido por área. */}
              {canSeeFinancials && ehUnidadeDeArea(form.unidade) && (
                <div className="space-y-2">
                  <Label htmlFor="produto-area-minima">Área mínima cobrada (m²)</Label>
                  <Input
                    id="produto-area-minima"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="deixe vazio para cobrar a área real"
                    value={form.area_minima_cobrada}
                    onChange={(e) =>
                      setForm({ ...form, area_minima_cobrada: e.target.value })
                    }
                  />
                  <p className="text-xs text-muted-foreground">
                    Peça menor que isso é faturada por este valor — cobre o setup da
                    máquina e o refile. Vale por peça: dez peças pequenas cobram dez
                    mínimos. Vazio, nada muda.
                  </p>
                </div>
              )}

              {/* Calculadora ao vivo */}
              <div className="grid grid-cols-3 gap-3 rounded-lg border bg-muted/30 p-3">
                <div>
                  <div className="text-xs text-muted-foreground">Margem atual</div>
                  <div className="font-mono font-semibold">
                    <MargemBadge status={status} margem={margem} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Markup</div>
                  <div className="font-mono font-semibold">
                    {markup ? `${markup.toFixed(2).replace(".", ",")}x` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Lucro / un</div>
                  <div className="font-mono font-semibold">
                    {margem === null ? "—" : formatBRL((preco * margem) / 100)}
                  </div>
                </div>
                {piso && (
                  <div className="col-span-3 text-base" data-testid="piso-do-produto">
                    Piso de preço: {piso}.
                  </div>
                )}
                <div className="col-span-3 text-sm text-muted-foreground" data-testid="base-da-margem">
                  {conta.completa
                    ? `Conta com o custo de produção de ${formatBRL(conta.custo)} (material, máquina, mão de obra, perdas e aluguel) e com imposto e cartão.`
                    : "Conta só com o custo do cadastro. Salve o produto e preencha a ficha para ver a margem com máquina, mão de obra e imposto."}
                </div>
                {avisoDeMargem(status, minima) && (
                  <div
                    className={`col-span-3 text-base ${status === "ruim" ? "text-red-700 dark:text-red-400" : "text-amber-700 dark:text-amber-400"}`}
                    role="alert"
                  >
                    {avisoDeMargem(status, minima)}
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          {/* Produção e ficha: como se faz e o que consome. Máquina e material
              estavam no bloco Comercial, escondidos de quem não vê o financeiro,
              mas são da produção — e o salvar sempre os gravou para todos. */}
          <TabsContent value="producao" className="space-y-3 pt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="produto-maquina">Máquina padrão</Label>
                <Select
                  value={form.maquina_padrao_id || "nenhuma"}
                  onValueChange={(v) =>
                    setForm({ ...form, maquina_padrao_id: v === "nenhuma" ? "" : v })
                  }
                >
                  <SelectTrigger id="produto-maquina">
                    <SelectValue placeholder="Nenhuma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhuma">Nenhuma</SelectItem>
                    {(maquinas as { id: string; nome: string }[]).map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Onde a peça é feita. É daqui que sai a largura da bobina no orçamento —
                  sem isso, ela é digitada a cada item.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="produto-material">Material principal</Label>
                <Select
                  value={form.material_principal_id || "nenhum"}
                  onValueChange={(v) =>
                    setForm({ ...form, material_principal_id: v === "nenhum" ? "" : v })
                  }
                >
                  <SelectTrigger id="produto-material">
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Nenhum</SelectItem>
                    {(materiais as { id: string; nome: string; unidade: string }[]).map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.nome} ({m.unidade})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  O insumo que domina o custo. A ficha técnica continua valendo para o
                  consumo exato.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="produto-2-tempo-estimado-min">Tempo estimado (min / {form.unidade})</Label>
                <Input id="produto-2-tempo-estimado-min"
                  type="number"
                  value={form.tempo_producao_min}
                  onChange={(e) =>
                    setForm({ ...form, tempo_producao_min: e.target.value })
                  }
                  placeholder="ex.: 8"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="produto-1-observacoes-internas" className="flex items-center gap-1.5">Observações internas<DicaIcone texto={dicaCampo("/produtos", "Observações internas")} rotulo="Observações internas" /></Label>
              <Textarea id="produto-1-observacoes-internas"
                value={form.observacoes_internas}
                onChange={(e) =>
                  setForm({ ...form, observacoes_internas: e.target.value })
                }
                placeholder="Gramatura, tinta, fornecedor preferido — não aparece para o cliente"
                rows={2}
              />
              <AvisoDeValorNoTexto texto={form.observacoes_internas} />
            </div>
            {/* A ficha é gravada pelo id: item novo salva antes; serviço não consome material. */}
            {form.id && form.tipo === "produto" ? (
              <ProdutoMateriaisEditor produtoId={form.id} produtoUnidade={form.unidade} />
            ) : (
              <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground" data-aviso-da-ficha="">
                {avisoDaFicha({ temId: !!form.id, tipo: form.tipo })}
              </p>
            )}
          </TabsContent>
        </Tabs>

        {/* O nome está na aba Dados: de outra aba, o botão travado não dizia por quê.
            Fora do rodapé: no celular o rodapé empilha ao contrário e o aviso ia
            parar embaixo de tudo. */}
        {!form.nome && aba !== "dados" && (
          <p className="text-right text-xs text-muted-foreground" data-falta-nome="">
            Falta o nome.{" "}
            <button type="button" className="text-link underline underline-offset-2" onClick={() => setAba("dados")}>
              Ir para Dados
            </button>
          </p>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" asChild>
            {/* O simulador abre já com este produto (ficha, máquina e tempo). */}
            <a href={form.id ? `/precificacao?produto=${form.id}` : "/precificacao"}>
              <Calculator className="h-4 w-4 mr-2" />
              Simular preço
            </a>
          </Button>
          <Button onClick={onSubmit} disabled={!form.nome || saving}>
            {saving ? "Salvando…" : form.id ? "Salvar alterações" : "Cadastrar item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ImportDialog({
  open,
  onOpenChange,
  onDone,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [importing, setImporting] = useState(false);

  function baixarModelo() {
    const csv =
      "sku,nome,categoria,tipo,unidade,custo_medio,preco_base,margem_minima,tempo_producao_min,descricao\n" +
      "EX-001,Exemplo Banner 440g,impressao_grande_formato,produto,m2,48,95,40,10,Exemplo de produto\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-produtos.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500_000) return toast.error("Arquivo > 500KB");
    const text = await file.text();
    const rows = parseCSV(text);
    if (rows.length === 0) return toast.error("CSV vazio ou inválido");
    if (rows.length > 500) return toast.error("Máximo 500 linhas por importação");
    setPreview(rows);
  }

  async function importar() {
    // Número que não dá para ler parava em zero sem avisar: o produto entrava de graça.
    const ilegivel = preview
      .filter((r) => r.nome)
      .find((r) =>
        [r.custo_medio, r.preco_base, r.margem_minima, r.tempo_producao_min].some(
          (v) => String(v ?? "").trim() !== "" && numeroDaPlanilha(v) === null,
        ),
      );
    if (ilegivel) {
      toast.error(`Confira os números de "${ilegivel.nome}": um deles não é um número. Nada foi importado.`);
      return;
    }
    setImporting(true);
    try {
      const payload = preview
        .filter((r) => r.nome)
        .map((r) => ({
          sku: r.sku || null,
          nome: r.nome,
          descricao: r.descricao || null,
          categoria: (r.categoria || "outros") as string,
          tipo: (r.tipo === "servico" ? "servico" : "produto") as string,
          unidade: r.unidade || "un",
          custo_medio: numeroDaPlanilha(r.custo_medio) ?? 0,
          preco_base: numeroDaPlanilha(r.preco_base) ?? 0,
          margem_minima: numeroDaPlanilha(r.margem_minima) || 30,
          tempo_producao_min: numeroDaPlanilha(r.tempo_producao_min),
          ativo: true,
        }));
      const { error } = await supabase.from("produtos").upsert(payload as never, {
        onConflict: "sku",
      });
      if (error) throw error;
      toast.success(`${payload.length} itens importados`);
      setPreview([]);
      if (fileRef.current) fileRef.current.value = "";
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setImporting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Importar catálogo via CSV</DialogTitle>
          <DialogDescription>
            Use o modelo abaixo. Itens com SKU existente são atualizados; novos
            são criados. Máximo 500 linhas por arquivo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={baixarModelo}>
              <Download className="h-4 w-4 mr-2" />
              Baixar modelo
            </Button>
            <Input ref={fileRef} type="file" accept=".csv" onChange={onFile} />
          </div>
          {preview.length > 0 && (
            <div className="border rounded max-h-[300px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Preço</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.slice(0, 50).map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-mono text-xs">{r.sku}</TableCell>
                      <TableCell>{r.nome}</TableCell>
                      <TableCell className="text-xs">{r.categoria}</TableCell>
                      <TableCell className="text-right font-mono">
                        {r.preco_base}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {preview.length > 50 && (
                <div className="p-2 text-xs text-muted-foreground text-center">
                  +{preview.length - 50} linhas adicionais
                </div>
              )}
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={importar}
            disabled={preview.length === 0 || importing}
          >
            {importing ? "Importando…" : `Importar ${preview.length} itens`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
