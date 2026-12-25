import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { condicaoCompleta, descricaoDaCondicao, lerCondicao } from "@/domain/orcamentos/acordo";
import { funcaoAusente } from "@/domain/orcamentos/acoes-do-orcamento";
import { pixDaEmpresa, type PixDaEmpresa } from "@/domain/pagamento/pix-da-empresa";
import {
  MENSAGEM_LINK_INDISPONIVEL,
  interpretarRespostaDoBanco,
  situacaoDoLink,
  validoAteDoLink,
  type RespostaDoLink,
  type SituacaoDoLink,
} from "@/domain/orcamentos/resposta-do-link";

/**
 * Link público do orçamento.
 *
 * O token é um UUID impossível de adivinhar gravado no próprio orçamento; ele
 * é a credencial do cliente. Como não existe sessão do outro lado, a leitura e
 * a aprovação usam o cliente administrativo — sempre filtrando pelo token e
 * devolvendo só o que o cliente pode ver.
 */

type ArtePublica = { url: string; nome: string };

export type OrcamentoPublico = {
  numero: number | string;
  titulo: string;
  status: string;
  cliente: string;
  emissao: string | null;
  /** Último dia em que o link responde, à tarde de Brasília para não voltar um dia na tela. */
  validade: string | null;
  /** Se o cliente ainda pode responder, e por que não. Servidor antigo não manda: a página deduz do status. */
  situacao?: SituacaoDoLink;
  entrega: string | null;
  total: number;
  desconto: number;
  soma_area: number | null;
  aprovado_em: string | null;
  aprovado_por_nome: string | null;
  /** "Pix · 50% na aprovação e 50% na entrega" — o combinado, quando já está completo. */
  pagamento: string | null;
  empresa: {
    nome: string;
    telefones: string | null;
    email: string | null;
    /** Para onde pagar. Servidor antigo não manda. */
    pix?: PixDaEmpresa | null;
  };
  itens: {
    descricao: string;
    unidade: string | null;
    quantidade: number;
    largura: number | null;
    altura: number | null;
    area_total: number | null;
    acabamento: string | null;
    valor_unitario: number;
    valor_total: number;
    artes: ArtePublica[];
  }[];
};

/**
 * Cria (ou reaproveita) o token do link do cliente.
 *
 * Até 05/10/2026 esta função lia `token_publico` direto da tabela com a sessão
 * de quem clicou. O papel `authenticated` não tem SELECT nessa coluna — o
 * grant por coluna existe justamente porque o token é a credencial do
 * cliente —, e tabela com grant por coluna recusa a consulta INTEIRA: 42501
 * para todo mundo, admin inclusive. O erro virava "Orçamento não encontrado" e
 * nenhum dos orçamentos chegou a ter link.
 *
 * Agora quem lê e grava o token é `orcamento_link_publico`, uma função do
 * banco que confere `orcamentos.send` antes de qualquer coisa. Ficou no banco,
 * e não na chave de serviço daqui, porque a regra de quem pode mandar o
 * orçamento já mora lá (has_permission, a mesma matriz das policies): uma
 * conferência só, no mesmo lugar, em vez de reescrever a permissão aqui e
 * torcer para as duas não divergirem. A chamada continua com a sessão de quem
 * clicou, como o resto deste arquivo que exige login.
 *
 * O erro sai com a causa real (falta de permissão, orçamento inexistente,
 * sessão vencida). O token nunca vai para log: é a senha do cliente.
 */
export const gerarLinkPublicoOrcamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { orcamentoId: string }) => input)
  .handler(async ({ data, context }) => {
    // `as any`: a função é nova e ainda não está nos tipos gerados do banco.
    const { data: token, error } = await (context.supabase.rpc as any)("orcamento_link_publico", {
      p_orcamento_id: data.orcamentoId,
    });
    if (error) {
      throw new Error(error.message || "Não foi possível gerar o link do cliente.");
    }
    if (typeof token !== "string" || token === "") {
      throw new Error("O banco não devolveu o link do cliente. Tente de novo.");
    }
    return { token };
  });

export const obterOrcamentoPublico = createServerFn({ method: "POST" })
  .inputValidator((input: { token: string }) => input)
  .handler(async ({ data }): Promise<OrcamentoPublico> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: orc } = await supabaseAdmin
      .from("orcamentos")
      .select("*")
      .eq("token_publico", data.token)
      .maybeSingle();
    if (!orc) throw new Error("Link inválido ou expirado");

    const o = orc as Record<string, any>;

    // "Cliente viu": a primeira abertura do link fica registrada e cada abertura é contada.
    // Não pode derrubar a página do cliente se falhar.
    try {
      await supabaseAdmin
        .from("orcamentos")
        .update({ visualizado_em: o.visualizado_em ?? new Date().toISOString(), visualizacoes: Number(o.visualizacoes ?? 0) + 1 } as never)
        .eq("id", o.id);
    } catch (e) {
      console.error("[orcamento-publico] não registrou a visualização", e);
    }

    const [{ data: itens }, { data: cliente }, { data: empresa }] = await Promise.all([
      supabaseAdmin.from("orcamento_itens").select("*").eq("orcamento_id", o.id).order("ordem"),
      o.cliente_id
        ? supabaseAdmin.from("clientes").select("nome, razao_social").eq("id", o.cliente_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabaseAdmin.from("empresa_config").select("*").limit(1).maybeSingle(),
    ]);

    const listaItens = (itens ?? []) as Record<string, any>[];
    const idsItens = listaItens.map((i) => i.id as string);

    const artesPorItem = new Map<string, ArtePublica[]>();
    if (idsItens.length > 0) {
      const { data: vinculos } = await supabaseAdmin
        .from("orcamento_item_arquivos")
        .select("item_id, arquivo_id, capa, ordem")
        .in("item_id", idsItens)
        .order("capa", { ascending: false })
        .order("ordem");

      const ids = [...new Set(((vinculos ?? []) as any[]).map((v) => v.arquivo_id as string))];
      const arquivos = ids.length
        ? ((await supabaseAdmin.from("arquivos").select("id, nome, caminho").in("id", ids)).data ??
          [])
        : [];
      const porId = new Map<string, { nome: string; caminho: string }>();
      for (const a of arquivos as any[]) porId.set(a.id, { nome: a.nome, caminho: a.caminho });

      for (const v of (vinculos ?? []) as any[]) {
        const arq = porId.get(v.arquivo_id);
        if (!arq) continue;
        const { data: assinada } = await supabaseAdmin.storage
          .from("arquivos-clientes")
          .createSignedUrl(arq.caminho, 3600);
        if (!assinada?.signedUrl) continue;
        const lista = artesPorItem.get(v.item_id) ?? [];
        lista.push({ url: assinada.signedUrl, nome: arq.nome });
        artesPorItem.set(v.item_id, lista);
      }
    }

    const somaArea = listaItens.reduce((s, i) => s + Number(i.area_total ?? 0), 0);
    const emp = (empresa ?? {}) as Record<string, any>;
    const c = (cliente ?? {}) as Record<string, any>;

    return {
      numero: o.numero,
      titulo: o.titulo,
      status: o.status,
      // `??` só pula nulo: razão social gravada como "" saía "Cliente: " vazio na página.
      cliente:
        [c.razao_social, c.nome, o.contato_nome]
          .map((v) => (typeof v === "string" ? v.trim() : ""))
          .find(Boolean) ?? "",
      emissao: o.created_at ?? null,
      validade: validoAteDoLink(o) ? `${validoAteDoLink(o)}T15:00:00.000Z` : null,
      situacao: situacaoDoLink(
        { status: String(o.status), os_id: o.os_id ?? null, enviado_em: o.enviado_em ?? null, created_at: o.created_at ?? null, validade_dias: o.validade_dias ?? null },
        new Date(),
      ),
      entrega: o.data_entrega_prometida ?? o.prazo ?? null,
      total: Number(o.valor_total ?? 0),
      desconto: Number(o.valor_subtotal ?? o.valor_total ?? 0) - Number(o.valor_total ?? 0),
      soma_area: somaArea > 0 ? somaArea : null,
      aprovado_em: o.aprovado_em ?? null,
      aprovado_por_nome: o.aprovado_por_nome ?? null,
      pagamento: condicaoCompleta(o.condicao_pagamento)
        ? `${String(lerCondicao(o.condicao_pagamento).forma)} · ${descricaoDaCondicao(lerCondicao(o.condicao_pagamento), Number(o.valor_total ?? 0))}`
        : null,
      empresa: {
        nome: emp.razao_social ?? emp.nome ?? "Bex Print",
        telefones: emp.telefones ?? emp.telefone ?? null,
        email: emp.email ?? null,
        pix: pixDaEmpresa(emp),
      },
      itens: listaItens.map((i) => ({
        descricao: String(i.descricao ?? ""),
        unidade: i.unidade ?? null,
        quantidade: Number(i.quantidade ?? 0),
        largura: i.largura != null ? Number(i.largura) : null,
        altura: i.altura != null ? Number(i.altura) : null,
        area_total: i.area_total != null ? Number(i.area_total) : null,
        acabamento: i.acabamento ?? null,
        valor_unitario: Number(i.valor_unitario ?? 0),
        valor_total: Number(i.valor_total ?? 0),
        artes: artesPorItem.get(i.id as string) ?? [],
      })),
    };
  });

/**
 * A resposta do cliente (17/11/2026). Quem decide e grava é `responder_orcamento_publico`, função do banco só
 * para a chave de serviço: só responde quem está em "enviado", sem OS e dentro da validade contada do envio.
 * Aqui só se repassa o pedido e se traduz o `codigo`. Se a função ainda não existe no banco, falha fechada:
 * a resposta não é gravada por outro caminho e o cliente recebe uma mensagem simples.
 */
export const responderOrcamentoPublico = createServerFn({ method: "POST" })
  .inputValidator((input: {
    token: string;
    decisao: "aprovado" | "ajuste";
    nome: string;
    observacao?: string;
  }) => {
    if (!input.token) throw new Error("Link inválido");
    if (!input.nome || input.nome.trim().length < 3) {
      throw new Error("Informe seu nome completo para registrar a resposta");
    }
    return input;
  })
  .handler(async ({ data }): Promise<RespostaDoLink> => {
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const ip =
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
      getRequestHeader("cf-connecting-ip") ??
      null;

    const { data: bruto, error } = await (supabaseAdmin.rpc as any)("responder_orcamento_publico", {
      p_token: data.token,
      p_decisao: data.decisao,
      p_nome: data.nome.trim(),
      p_observacao: data.observacao?.trim() || null,
      p_ip: ip,
    });
    if (error) {
      if (!funcaoAusente(error)) console.error("[orcamento-publico] a resposta do cliente falhou", error);
      throw new Error(MENSAGEM_LINK_INDISPONIVEL);
    }
    const resposta = interpretarRespostaDoBanco(bruto);

    // Aprovou e o pedido está completo: vira OS sem esperar ninguém lembrar. O banco nunca lança aqui
    // (devolve o motivo) e a aprovação já está gravada, então uma recusa só deixa o orçamento "aprovado"
    // para o lembrete diário.
    if (resposta.ok && resposta.status === "aprovado") {
      const orcamentoId = (bruto as { orcamento_id?: unknown }).orcamento_id;
      if (typeof orcamentoId === "string") {
        try {
          await (supabaseAdmin.rpc as any)("converter_aprovado_pelo_cliente", { p_orcamento_id: orcamentoId });
        } catch (e) {
          console.error("[orcamento-publico] conversão automática falhou", e);
        }
      }
    }

    return resposta;
  });
