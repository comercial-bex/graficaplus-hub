/* eslint-disable @typescript-eslint/no-explicit-any -- `rpc as any`: funções fora dos tipos gerados; é a forma que tests/rpc-assinaturas lê */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  comecar,
  pedidoPronto,
  responderAoCliente,
  type EstadoDaConversa,
  type Passada,
} from "@/domain/autoatendimento/conversa";
import type { CatalogoDoAutoatendimento } from "@/domain/autoatendimento/previa";
import { lerCatalogo } from "@/lib/api/autoatendimento.functions";
import { gravarRascunho, type LerPrecoDeVenda } from "@/lib/api/orcamento-ia.functions";

/**
 * O autoatendimento na conversa de verdade. NASCE DESLIGADO: com `autoatendimento_config.estado = 'desligada'` lê essa
 * linha e sai, sem gravar nada.
 *
 * Quem ele atende é decisão do banco (`autoatendimento_cobre`), conferida de novo na hora de gravar. As falas saem por
 * `autoatendimento_gravar`, que recusa qualquer texto com valor. No fim nasce um orçamento em rascunho que exige a
 * aprovação interna, e a conversa passa para a equipe: o cliente só vê valor depois que alguém aprova e envia.
 */

/** Conversa parada por mais que isto recomeça do menu. */
export const VALIDADE_DO_ROTEIRO_MS = 24 * 60 * 60 * 1000;
const TEMPO_DO_ENVIO_MS = 20_000;

export type ResultadoDoAutoatendimento = { atende: boolean; motivo: string };

export type Guardada = {
  estado: EstadoDaConversa;
  versao: number;
  terminou_em: string | null;
  updated_at: string;
};

/** O preço de venda para o servidor, que não tem pessoa logada: a visão `produtos_comercial` devolve vazio para ele. */
export const precoDeVendaDoServidor =
  (db: any): LerPrecoDeVenda =>
  async (ids) => {
    let produtos = db
      .from("produtos")
      .select("id, nome, unidade, area_minima_cobrada, maquina_padrao_id");
    let precos = db.from("produto_precos").select("produto_id, preco_base");
    if (ids) {
      produtos = produtos.in("id", ids);
      precos = precos.in("produto_id", ids);
    }
    const [p, v] = await Promise.all([produtos, precos]);
    if (p.error || v.error) return { data: null, error: p.error ?? v.error };
    const preco = new Map(((v.data ?? []) as any[]).map((x) => [x.produto_id, x.preco_base]));
    return {
      data: ((p.data ?? []) as any[]).map((x) => ({ ...x, preco_base: preco.get(x.id) ?? null })),
      error: null,
    };
  };

/** O próximo passo: conversa nova, vencida ou já terminada recomeça; as outras continuam de onde pararam. */
export function proximaPassada(
  guardada: Guardada | null,
  mensagem: { tipo: string; texto: string | null },
  c: CatalogoDoAutoatendimento,
  agora = Date.now(),
): Passada {
  const vale =
    guardada &&
    !guardada.terminou_em &&
    agora - new Date(guardada.updated_at).getTime() < VALIDADE_DO_ROTEIRO_MS;
  const inicio = vale ? null : comecar(c);
  if (inicio && inicio.estado.passo === "equipe") return inicio;
  const estado = inicio?.estado ?? guardada!.estado;
  const texto = (mensagem.texto ?? "").trim();
  if (mensagem.tipo !== "texto" || !texto) {
    // Áudio, foto ou arquivo: o roteiro não lê, a equipe continua.
    const r = responderAoCliente(estado, "equipe", c);
    return { ...r, estado: { ...r.estado, motivo: "o cliente mandou áudio, foto ou arquivo" } };
  }
  const r = responderAoCliente(estado, texto, c);
  // "Bom dia" na primeira mensagem não é erro: mostra o menu.
  return inicio && r.estado.passo === "produto" && r.estado.erros > 0 ? inicio : r;
}

const falhar = (e: { message?: string } | null) => {
  if (e) throw new Error(e.message ?? "erro do banco");
};

export async function atender(
  db: any,
  conversaId: string,
  mensagemId: string,
  despachar: () => Promise<void> = despacharAgora,
  tentativas = 3,
): Promise<ResultadoDoAutoatendimento> {
  const { data: config, error } = await db
    .from("autoatendimento_config")
    .select("estado")
    .maybeSingle();
  falhar(error);
  if (config?.estado !== "teste" && config?.estado !== "ligada")
    return { atende: false, motivo: "desligada" };
  const cobre = await (db.rpc as any)("autoatendimento_cobre", { p_conversa_id: conversaId });
  falhar(cobre.error);
  if (cobre.data !== true) return { atende: false, motivo: "fora_da_cobertura" };

  const [guardada, mensagem, conversa, catalogo] = await Promise.all([
    db
      .from("autoatendimento_conversas")
      .select("estado, versao, terminou_em, updated_at, ultima_mensagem_id")
      .eq("conversa_id", conversaId)
      .maybeSingle(),
    db.from("whatsapp_mensagens").select("tipo, texto").eq("id", mensagemId).maybeSingle(),
    db
      .from("whatsapp_conversas")
      .select("telefone, nome_contato, cliente_id")
      .eq("id", conversaId)
      .maybeSingle(),
    lerCatalogo(db, precoDeVendaDoServidor(db)),
  ]);
  falhar(guardada.error ?? mensagem.error ?? conversa.error);
  if (!mensagem.data) return { atende: false, motivo: "mensagem_nao_encontrada" };

  const passada = proximaPassada(guardada.data as Guardada | null, mensagem.data, catalogo);
  const { passo, motivo } = passada.estado;
  const fim =
    passo === "pronto"
      ? "pedido completo, confira o rascunho e peça a aprovação"
      : passo === "equipe"
        ? (motivo ?? "a equipe continua")
        : null;
  const gravou = await (db.rpc as any)("autoatendimento_gravar", {
    p_conversa_id: conversaId,
    p_mensagem_id: mensagemId,
    p_versao: guardada.data?.versao ?? 0,
    p_estado: passada.estado,
    p_falas: passada.falas,
    p_fim: fim,
  });
  falhar(gravou.error);
  if (gravou.data !== true) {
    const { data: agora, error: erroAgora } = await db
      .from("autoatendimento_conversas")
      .select("versao, ultima_mensagem_id")
      .eq("conversa_id", conversaId)
      .maybeSingle();
    falhar(erroAgora);
    // Outra mensagem do cliente andou no meio: responde esta a partir de onde a conversa está agora.
    const outraAndou =
      agora &&
      agora.ultima_mensagem_id !== mensagemId &&
      agora.versao !== (guardada.data?.versao ?? 0);
    if (outraAndou && tentativas > 1)
      return atender(db, conversaId, mensagemId, despachar, tentativas - 1);
    // Mensagem repetida, ou alguém da equipe assumiu neste instante: não responde.
    return { atende: true, motivo: "ja_andou" };
  }

  const pedido = passo === "pronto" ? pedidoPronto(passada.estado, catalogo) : null;
  if (pedido) {
    let campos: { orcamento_id?: string; falha?: string };
    try {
      const r = await gravarRascunho(db, precoDeVendaDoServidor(db), {
        contato_nome:
          conversa.data?.nome_contato || conversa.data?.telefone || "Cliente do WhatsApp",
        contato_telefone: conversa.data?.telefone ?? null,
        pedido: "Pedido feito pelo cliente no autoatendimento do WhatsApp.",
        leitura: pedido.leitura,
        exige_aprovacao: true,
        conversa_id: conversaId,
        cliente_id: conversa.data?.cliente_id ?? null,
      });
      campos = {
        orcamento_id: r.orcamento_id,
        ...(r.falharam.length > 0
          ? { falha: `falta conferir: ${r.falharam.join(", ")}`.slice(0, 500) }
          : {}),
      };
    } catch (e) {
      campos = {
        falha: `o rascunho não foi criado: ${e instanceof Error ? e.message : "erro"}`.slice(
          0,
          500,
        ),
      };
    }
    const { error: erroFinal } = await db
      .from("autoatendimento_conversas")
      .update(campos)
      .eq("conversa_id", conversaId);
    if (erroFinal)
      console.error("[autoatendimento] não ligou o rascunho à conversa", erroFinal.code ?? "");
  }
  await despachar();
  return { atende: true, motivo: passo };
}

/** Tenta enviar já; se demorar ou falhar, a linha continua na fila e a rodada do servidor manda. */
async function despacharAgora(): Promise<void> {
  let teto: ReturnType<typeof setTimeout> | undefined;
  try {
    const { rodadaDoServidor } = await import("@/lib/api/whatsapp-enviar.server");
    await Promise.race([
      rodadaDoServidor({ varrer: false }),
      new Promise<void>((resolve) => {
        teto = setTimeout(resolve, TEMPO_DO_ENVIO_MS);
      }),
    ]);
  } catch (e) {
    console.error("[autoatendimento] envio", e instanceof Error ? e.name : "erro");
  } finally {
    if (teto) clearTimeout(teto);
  }
}

/** Para o webhook: nunca lança. */
export async function autoatendimentoSemDerrubar(
  conversaId: string,
  mensagemId: string,
): Promise<ResultadoDoAutoatendimento> {
  try {
    return await atender(supabaseAdmin, conversaId, mensagemId);
  } catch (e) {
    console.error("[autoatendimento]", e instanceof Error ? e.name : "erro");
    return { atende: false, motivo: "erro" };
  }
}
