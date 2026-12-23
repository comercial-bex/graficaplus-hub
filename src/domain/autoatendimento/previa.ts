import type {
  ProcessoDaResposta,
  ServicoDaResposta,
} from "@/domain/orcamentos/cobranca-das-respostas";
import { cobrancasDasRespostas } from "@/domain/orcamentos/cobranca-das-respostas";
import { areaExataCobradaDoLote } from "@/domain/encaixe/linha-do-lote";
import type { FaixaPreco } from "@/domain/orcamentos/faixas";
import {
  linhasDoAcabamento,
  precoDeTabela,
  type ItemDaIa,
  type ProdutoParaIa,
  type ServicoDoAcabamento,
} from "@/domain/orcamentos/orcamento-com-ia";

/** O produto como o autoatendimento usa: o roteiro da IA mais o preço de tabela. */
export type ProdutoDoAutoatendimento = ProdutoParaIa & {
  preco: number | null;
  area_minima: number | null;
  faixas: FaixaPreco[];
  /** A maior peça que a máquina faz; nulo quando o rolo não limita o comprimento. */
  maior_peca: { largura: number; altura: number } | null;
};

export type CatalogoDoAutoatendimento = {
  produtos: ProdutoDoAutoatendimento[];
  servicos_do_acabamento: ServicoDoAcabamento[];
  processos: ProcessoDaResposta[];
  servicos: ServicoDaResposta[];
};

export type LinhaDaPrevia = { descricao: string; total: number };

export type Previa = {
  linhas: LinhaDaPrevia[];
  total: number;
  /** O que não entrou na conta: hora de instalação, km, criação de arte. */
  a_confirmar: string[];
};

const AREA = ["m2", "m²"];
export const ehPorArea = (unidade: string | null) => AREA.includes((unidade ?? "").toLowerCase());
const centavos = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * O orçamento prévio: a mesma conta que o banco faz ao gravar o rascunho (`tg_item_precificar_por_area`). A área é da
 * peça exata, com o mínimo por peça, e o total arredonda uma vez. Sem preço vigente devolve nulo: nunca R$ 0,00.
 */
export function calcularPrevia(item: ItemDaIa, catalogo: CatalogoDoAutoatendimento): Previa | null {
  const p = catalogo.produtos.find((x) => x.id === item.produto_id);
  if (!p) return null;
  const preco = precoDeTabela(item, p.preco, p.faixas);
  if (!(Number(preco) > 0)) return null;
  const peca = {
    largura: item.largura_m ?? 0,
    altura: item.altura_m ?? 0,
    quantidade: item.quantidade,
  };
  const porArea = ehPorArea(p.unidade);
  if (porArea && !(peca.largura > 0 && peca.altura > 0)) return null;
  const base = porArea ? areaExataCobradaDoLote(peca, p.area_minima) : peca.quantidade;
  const linhas: LinhaDaPrevia[] = [{ descricao: p.nome, total: centavos(base * Number(preco)) }];
  const aConfirmar: string[] = [];
  const cobrados = new Set<string>();

  for (const c of cobrancasDasRespostas({
    perguntas: p.checklist ?? [],
    respostas: item.respostas ?? [],
    processos: catalogo.processos,
    servicos: catalogo.servicos,
    peca,
    informadas: {},
    linhasDoOrcamento: [],
    itemAtualId: null,
  })) {
    if (c.estado === "cobra" && c.servico) {
      linhas.push({ descricao: c.servico.nome, total: c.total });
      cobrados.add(c.servico.id);
      // Processo sem serviço ligado (máscara, embalagem) não é cobrado à parte: não há o que confirmar com o cliente.
      // Serviço ligado e sem preço, sim: a equipe precisa saber que ele ficou de fora.
    } else if (
      c.estado === "falta_quantidade" ||
      c.estado === "falta_medida" ||
      (c.estado === "sem_preco" && c.servico)
    )
      aConfirmar.push(c.nome);
  }

  const { linhas: doAcabamento, pendentes } = linhasDoAcabamento(
    item,
    catalogo.servicos_do_acabamento,
  );
  aConfirmar.push(...pendentes);
  for (const l of doAcabamento.filter((x) => !cobrados.has(x.produto_id))) {
    // Serviço sem preço não vira linha de R$ 0,00.
    if (!(l.valor_unitario > 0)) {
      aConfirmar.push(l.descricao);
      continue;
    }
    // Linha sem medida cobra no mínimo 1 no banco.
    const quantidade =
      l.preco_m2 != null ? areaExataCobradaDoLote(peca) : Math.max(l.quantidade, 1);
    linhas.push({ descricao: l.descricao, total: centavos(quantidade * l.valor_unitario) });
  }
  return {
    linhas,
    total: centavos(linhas.reduce((s, l) => s + l.total, 0)),
    a_confirmar: aConfirmar,
  };
}
