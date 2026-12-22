import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { funcaoAusente } from "@/domain/orcamentos/acoes-do-orcamento";
import {
  lerPesquisaDoBanco,
  lerRespostaDoBanco,
  tokenDaPesquisaValido,
  type PesquisaPublica,
  type RespostaDaPesquisa,
} from "@/domain/pos-venda/pesquisa";
import { origemPublica } from "@/lib/api/documento-whatsapp.functions";

/**
 * Pesquisa do pós-venda. Exceção à regra da caixa de entrada, como a do PDF: mora fora de
 * `whatsapp-caixa.functions.ts`, com a mesma trava. As funções SQL só o service_role executa, e
 * `pesquisa_enviar` confere no banco a permissão de quem clicou. Nada sai sem o clique de uma pessoa.
 *
 * Nas duas funções públicas o token do link é a credencial do cliente: nunca vai para log.
 */

const FALHOU = "Não foi possível abrir a pesquisa agora. Tente de novo em instantes.";

export type PesquisaNaFila = { filaId: string; mensagemId: string };

export async function executarEnvioDaPesquisa(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  admin: any,
  usuarioId: string,
  pesquisaId: string,
): Promise<PesquisaNaFila> {
  const { data, error } = await admin.rpc("pesquisa_enviar", {
    p_usuario: usuarioId,
    p_pesquisa_id: pesquisaId,
    p_origem: origemPublica(),
  });
  if (error) {
    throw new Error(
      funcaoAusente(error)
        ? "O envio da pesquisa ainda não está disponível no banco. Nada foi enviado."
        : error.message || "Não foi possível enviar a pesquisa.",
    );
  }
  if (!data?.fila_id || !data?.mensagem_id)
    throw new Error("O banco não devolveu a fila do envio.");
  return { filaId: String(data.fila_id), mensagemId: String(data.mensagem_id) };
}

export const enviarPesquisaAoCliente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ pesquisaId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<PesquisaNaFila> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return executarEnvioDaPesquisa(supabaseAdmin, context.userId, data.pesquisaId);
  });

export const obterPesquisaPublica = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: z.string().max(100) }).parse(d))
  .handler(async ({ data }): Promise<PesquisaPublica> => {
    if (!tokenDaPesquisaValido(data.token)) return { codigo: "nao_encontrada" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: bruto, error } = await (supabaseAdmin.rpc as any)("pesquisa_publica_ler", {
      p_token: data.token,
    });
    if (error) {
      console.error("[pesquisa] a leitura falhou", error.code);
      throw new Error(FALHOU);
    }
    return lerPesquisaDoBanco(bruto);
  });

export const responderPesquisaPublica = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        token: z.string().refine(tokenDaPesquisaValido, "Link inválido"),
        nota: z.number().int().min(0).max(10),
        comentario: z.string().max(2000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<RespostaDaPesquisa> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: bruto, error } = await (supabaseAdmin.rpc as any)("pesquisa_publica_responder", {
      p_token: data.token,
      p_nota: data.nota,
      p_comentario: data.comentario?.trim() || null,
    });
    if (error) {
      console.error("[pesquisa] a resposta falhou", error.code);
      throw new Error("Não foi possível registrar sua resposta agora. Tente de novo em instantes.");
    }
    return lerRespostaDoBanco(bruto);
  });
