import { camposDeOrigem } from "@/domain/whatsapp/origem-do-anuncio";
/* eslint-disable @typescript-eslint/no-explicit-any -- `rpc as any`: funções fora dos tipos gerados; é a forma que tests/rpc-assinaturas lê */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import {
  chaveDoEvento,
  classificarEventoZapi,
  eventoSemRegistro,
  type EventoZapi,
  type Midia,
} from "@/domain/whatsapp/evento-zapi";
import { hashDoSegredo, hashesIguais } from "@/domain/whatsapp/segredo-webhook";

/**
 * Receptor do webhook do Z-API — o endereço que se cola no painel deles.
 *
 * ORDEM DAS COISAS
 *   1. Confere quem chama: instância cadastrada + hash do segredo da URL.
 *      Sem hash cadastrado, recusa (o antigo aceitava tudo nesse caso).
 *   2. Devolve 200 SEM GRAVAR o que é só barulho: presença (fulano ficou
 *      online) e recibo de `status@broadcast` (a empresa viu um status). Em
 *      06/10/2026 eram 20 dos 46 eventos do histórico.
 *   3. GRAVA O EVENTO CRU antes de processar, em whatsapp_webhook_eventos.
 *      Se o processamento falhar, o evento não se perde — e a chave única
 *      (provedor, external_id) barra o reenvio do Z-API.
 *   4. Processa pelo `type` do evento.
 *   5. Responde 200 quando terminou. Se a gravação do passo 3 falhar (banco
 *      fora), responde 500 para o Z-API tentar de novo — é a única falha em
 *      que reenviar ajuda.
 *
 * A gravação da mensagem é UMA função do banco (whatsapp_registrar_mensagem):
 * normaliza o telefone com a mesma regra das colunas geradas e resolve
 * cliente, lead e conversa de uma vez. Este arquivo não normaliza telefone —
 * foi exatamente o que o receptor antigo errou.
 *
 * MÍDIA QUE FALHA DEIXA RASTRO (06/10/2026). A cópia da mídia é bônus: a
 * mensagem fica gravada com o link do Z-API mesmo que a cópia falhe. Mas
 * antes o motivo só voltava ao Z-API na resposta HTTP, que ninguém lê — e um
 * PDF de cliente ficou no bucket sem linha em `arquivos` e sem ponteiro na
 * mensagem, invisível. Agora o motivo vai para `whatsapp_mensagens.erro`,
 * para `whatsapp_webhook_eventos.erro` (o Monitor mostra "processado com
 * falha") e para `whatsapp_logs`; e `reprocessarMidia` refaz a cópia sem
 * duplicar o que já está no bucket.
 */

const BUCKET = "whatsapp-midias";
/**
 * Mídia maior que isso fica só com o link do Z-API (vale por 30 dias). Era 16 MB; um PNG de
 * arte 97×150 cm mandado pelo cliente passa disso com folga (27/10/2026). 45 MB fica abaixo do
 * teto de 50 MB por objeto do Storage.
 */
const LIMITE_MIDIA_BYTES = 45 * 1024 * 1024;

type Resposta = Record<string, unknown>;

function json(status: number, corpo: Resposta): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export function saudeDoWebhook(): Response {
  // GET sem efeito colateral: prova que a rota está publicada, sem expor nada.
  return json(200, { ok: true, servico: "webhook do Z-API", metodo: "POST" });
}

export async function processarWebhookZapi(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") ?? "";

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json(400, { ok: false, erro: "corpo não é JSON" });
  }

  const evento = classificarEventoZapi(payload);
  if (!evento.instanceId) {
    return json(400, { ok: false, erro: "evento sem instanceId" });
  }

  const { data: instancia, error: erroInstancia } = await supabaseAdmin
    .from("whatsapp_instancias")
    .select("id, webhook_secret_hash, ativa")
    .eq("zapi_instance_id", evento.instanceId)
    .maybeSingle();
  if (erroInstancia) return json(500, { ok: false, erro: "falha ao consultar a instância" });
  if (!instancia) return json(404, { ok: false, erro: "instância não cadastrada no sistema" });
  if (!instancia.ativa) return json(410, { ok: false, erro: "instância desativada" });
  if (!instancia.webhook_secret_hash) {
    return json(401, { ok: false, erro: "gere a URL do webhook no sistema antes de conectar" });
  }
  if (!hashesIguais(await hashDoSegredo(token), instancia.webhook_secret_hash)) {
    return json(401, { ok: false, erro: "token inválido" });
  }

  // Barulho: 200 sem INSERT. Só depois de conferir o token — ninguém de fora
  // descobre nada pela resposta.
  const barulho = eventoSemRegistro(payload);
  if (barulho) return json(200, { ok: true, value: true, ignorado: barulho, registrado: false });

  const registro = await registrarEvento(payload);
  if (!registro.ok) return json(500, { ok: false, erro: "falha ao registrar o evento" });
  if (registro.jaProcessado) return json(200, { ok: true, value: true, duplicado: true });

  let resultado: Resposta = {};
  let erro: string | null = null;
  try {
    resultado = await tratar(evento, instancia.id, registro.id, payload);
  } catch (e) {
    erro = e instanceof Error ? e.message : String(e);
  }

  // Processado com falha: a mensagem entrou, a mídia não. Fica processado_em
  // E o erro — é o estado que o Monitor mostra como "processado com falha".
  const falhaParcial =
    typeof resultado.midia_erro === "string"
      ? `cópia da mídia falhou: ${resultado.midia_erro}`
      : null;
  await supabaseAdmin
    .from("whatsapp_webhook_eventos")
    .update({ processado_em: erro ? null : new Date().toISOString(), erro: erro ?? falhaParcial })
    .eq("id", registro.id);

  // Toda chamada autenticada conta como sinal de vida da conexão: é o que a
  // tela mostra como "último evento recebido".
  await supabaseAdmin
    .from("whatsapp_instancias")
    .update({ ultimo_evento_at: new Date().toISOString() })
    .eq("id", instancia.id);

  if (erro) {
    // Evento gravado e não processado: o reenvio do Z-API reprocessa, porque
    // a checagem de repetido só barra o que tem processado_em.
    return json(500, { ok: false, erro });
  }

  // A foto do contato (14/10/2026): vem em todo ReceivedCallback, inclusive no
  // eco do que a própria API mandou. Mudou (ou a conversa não tem), guarda a
  // cópia. Nunca derruba o 200: a mensagem já está gravada.
  // (fotoDoEvento filtra: só ReceivedCallback de pessoa, com link do WhatsApp.)
  try {
    const { fotoPeloWebhook } = await import("@/lib/api/whatsapp-fotos.server");
    const foto = await fotoPeloWebhook(payload, instancia.id);
    if (foto) resultado.foto = foto;
  } catch (e) {
    resultado.foto = `foto: ${e instanceof Error ? e.message : String(e)}`;
  }

  // A assistente de IA (caixa v3): só para mensagem NOVA de cliente — nem eco
  // do celular, nem modelo de empresa, nem reenvio. Roda aqui dentro, com
  // teto de tempo, e nunca derruba o 200: a mensagem já está gravada.
  const alvo = alvoDoAssistente(evento, resultado);

  // O autoatendimento (23/12/2026): roteiro fixo de produto, medida e quantidade. Com a chave desligada (o estado de
  // nascença) lê a configuração e sai. A conversa que ele atende não passa pela triagem, pelo agente nem pela assistente,
  // para o cliente não receber duas respostas. Nunca derruba o 200.
  if (alvo) {
    try {
      const { autoatendimentoSemDerrubar } = await import("@/lib/api/autoatendimento.server");
      const r = await autoatendimentoSemDerrubar(alvo.conversaId, alvo.mensagemId);
      resultado.autoatendimento = r;
      if (r.atende) return json(200, { ok: true, value: true, tipo: evento.tipo, ...resultado });
    } catch (e) {
      resultado.autoatendimento = { atende: false, motivo: e instanceof Error ? e.name : "erro" };
    }
  }

  // A triagem de boas-vindas (Onda B): DEPOIS de gravar a mensagem e ANTES da assistente. Com a triagem desligada (o
  // estado de nascença) ela lê a configuração e sai. Nunca derruba o 200: `triagemSemDerrubar` não lança e tem teto de
  // tempo. A assistente consulta a mesma fonte de "quem responde" (triagem_dono_da_conversa) dentro de `rodarAssistente`,
  // então triagem ativa e assistente nunca respondem à mesma mensagem.
  if (alvo) {
    try {
      const { triagemSemDerrubar } = await import("@/lib/api/whatsapp-triagem.server");
      resultado.triagem = await triagemSemDerrubar(alvo.conversaId, alvo.mensagemId, {
        ehGrupo: eventoDeGrupo(evento),
      });
    } catch (e) {
      resultado.triagem = { acao: "erro", etapa: "importacao", erro: e instanceof Error ? e.name : "erro" };
    }
  }

  // O agente que ESCOLHE respostas aprovadas (C3): entre a triagem e a assistente de texto livre. Só age em conversa cuja
  // triagem terminou e que o degrau da escada dele cobre; com o agente desligado (o estado de nascença) lê a configuração e
  // sai. Nunca escreve texto livre: o banco enfileira o texto aprovado da base. Nunca derruba o 200: `agenteSemDerrubar` não
  // lança e tem teto de tempo. A assistente consulta a mesma fonte de "quem responde" e fica em silêncio quando o dono é o agente.
  if (alvo) {
    try {
      const { agenteSemDerrubar } = await import("@/lib/api/agente-escolhe.server");
      resultado.agente = await agenteSemDerrubar(alvo.conversaId, alvo.mensagemId);
    } catch (e) {
      resultado.agente = { acao: "erro", etapa: "importacao", erro: e instanceof Error ? e.name : "erro" };
    }
  }

  if (alvo) {
    try {
      const { assistenteSemDerrubar } = await import("@/lib/api/whatsapp-assistente.server");
      resultado.assistente = await assistenteSemDerrubar(alvo.conversaId, alvo.mensagemId);
    } catch (e) {
      resultado.assistente = { acao: "erro", erro: e instanceof Error ? e.message : String(e) };
    }
  }
  return json(200, { ok: true, value: true, tipo: evento.tipo, ...resultado });
}

/** O telefone do evento é de grupo (`...-group`, `...@g.us`)? A mensagem de grupo já é descartada antes, mas a triagem confere. */
export function eventoDeGrupo(evento: EventoZapi): boolean {
  return evento.tipo === "mensagem" && /(-group|@g\.us)/i.test(evento.telefone);
}

/** A mensagem que a assistente deve olhar, ou `null`. */
export function alvoDoAssistente(
  evento: EventoZapi,
  resultado: Resposta,
): { conversaId: string; mensagemId: string } | null {
  if (evento.tipo !== "mensagem" || evento.deMim || evento.deModelo) return null;
  const m = resultado.mensagem as
    | { duplicada?: boolean; mensagem_id?: string; conversa_id?: string }
    | undefined;
  if (!m || m.duplicada || !m.mensagem_id || !m.conversa_id) return null;
  return { conversaId: m.conversa_id, mensagemId: m.mensagem_id };
}

async function registrarEvento(
  payload: unknown,
): Promise<{ ok: false } | { ok: true; id: string; jaProcessado: boolean }> {
  const chave = chaveDoEvento(payload);

  if (chave) {
    const { data: existente } = await supabaseAdmin
      .from("whatsapp_webhook_eventos")
      .select("id, processado_em")
      .eq("provedor", "zapi")
      .eq("external_id", chave)
      .maybeSingle();
    if (existente) {
      return { ok: true, id: existente.id, jaProcessado: existente.processado_em !== null };
    }
  }

  // external_id é NOT NULL. Evento sem chave derivável (tipo desconhecido sem
  // `momment`) ganha uma única: fica registrado, só não tem como barrar reenvio.
  const { data, error } = await supabaseAdmin
    .from("whatsapp_webhook_eventos")
    .insert({
      provedor: "zapi",
      external_id: chave ?? `sem-chave:${crypto.randomUUID()}`,
      payload: payload as never,
    })
    .select("id")
    .single();

  if (error) {
    // Duas entregas simultâneas: a outra ganhou a corrida da chave única.
    if (chave && /duplicate key|23505/.test(`${error.code} ${error.message}`)) {
      return { ok: true, id: "", jaProcessado: true };
    }
    return { ok: false };
  }
  return { ok: true, id: data.id, jaProcessado: false };
}

async function tratar(
  evento: EventoZapi,
  instanciaId: string,
  eventoId: string,
  payloadCru?: unknown,
): Promise<Resposta> {
  switch (evento.tipo) {
    case "ignorado":
      return { ignorado: evento.motivo };

    case "conexao": {
      const { error } = await supabaseAdmin
        .from("whatsapp_instancias")
        .update({
          conectado: evento.conectado,
          status: evento.conectado ? "conectada" : "desconectada",
        })
        .eq("id", instanciaId);
      if (error) throw new Error(error.message);
      return { conectado: evento.conectado };
    }

    case "status": {
      // `rpc as any` (idioma do projeto): as funções novas ainda não estão nos
      // tipos gerados, e é essa forma que tests/rpc-assinaturas sabe ler.
      const { data, error } = await (supabaseAdmin.rpc as any)("whatsapp_registrar_status", {
        p_instancia_id: instanciaId,
        p_ids: evento.ids,
        p_status: evento.status,
        p_momento: evento.momento?.toISOString() ?? null,
      });
      // Recibo do grupo da equipe: a função do banco só grava entregue e lido na linha da
      // notificacoes_fila pelo id (não há conversa de grupo, e nenhuma é criada). Perder um
      // recibo de grupo não custa nada e não pode virar 500 (o Z-API reenviaria o recibo): a
      // falha fica no log e no resultado. O recibo de conversa de cliente segue lançando.
      if (error && evento.grupo) {
        console.warn("[webhook] recibo do grupo não gravado:", error.message);
        return { recibo_erro: error.message, grupo: true };
      }
      if (error) throw new Error(error.message);
      return evento.grupo ? { recibo: data as Resposta, grupo: true } : { recibo: data as Resposta };
    }

    case "mensagem": {
      const resposta = await gravarMensagem(evento, instanciaId, eventoId, payloadCru);
      // A mensagem do CLIENTE ensina o lid à conversa: é por ele que a digitada no celular da
      // empresa (phone "<n>@lid") acha a conversa. Depois do registro, e acessório: nunca
      // derruba o evento.
      const gravada = resposta.mensagem as { duplicada?: boolean; conversa_id?: string } | undefined;
      if (!evento.deMim && evento.chatLid && gravada?.conversa_id) {
        try {
          const { data, error } = await (supabaseAdmin.rpc as any)("whatsapp_aprender_lid", {
            p_conversa_id: gravada.conversa_id,
            p_chat_lid: evento.chatLid,
          });
          if (error) console.warn("[webhook] lid da conversa não aprendido:", error.message);
          // `false` sem erro: a conversa já tem outro lid ou o lid é de outra conversa. Deixa
          // rastro (só ids, nunca telefone) para quem estranhar a falta das mensagens do celular.
          else if (data === false) {
            console.warn("[webhook] lid da conversa não aprendido (já tem outro lid ou é de outra conversa):", {
              conversa_id: gravada.conversa_id,
              chat_lid: evento.chatLid,
            });
          }
        } catch (e) {
          console.warn("[webhook] lid da conversa não aprendido:", e instanceof Error ? e.message : e);
        }
      }
      return resposta;
    }

    case "mensagem_do_celular": {
      // Digitada no celular da empresa para um contato que só vem pelo lid. Acha a conversa
      // pelo lid que o cliente ensinou; sem conversa conhecida, nada é gravado (um lid nunca
      // abre lead nem conversa). Erro de leitura lança: o evento fica para o reenvio.
      const { data, error } = await (supabaseAdmin.rpc as any)("whatsapp_conversa_do_lid", {
        p_instancia_id: instanciaId,
        p_chat_lid: evento.chatLid,
      });
      if (error) throw new Error(error.message);
      const linha = (Array.isArray(data) ? data[0] : data) as
        | { conversa_id?: string | null; telefone?: string | null }
        | null
        | undefined;
      if (!linha?.conversa_id || !linha.telefone) {
        return { ignorado: "mensagem do celular da empresa: chatLid sem conversa conhecida" };
      }
      // O mesmo caminho da saída digitada no celular com telefone: completa a pendente,
      // grava como saída com o telefone da conversa (nunca lead), marca origem "celular" e
      // copia a mídia.
      return gravarMensagem(
        {
          tipo: "mensagem",
          instanceId: evento.instanceId,
          messageId: evento.messageId,
          telefone: linha.telefone,
          deMim: true,
          deModelo: false,
          nome: null,
          tipoMensagem: evento.tipoMensagem,
          texto: evento.texto,
          legenda: evento.legenda,
          midia: evento.midia,
          momento: evento.momento,
          chatLid: null,
        },
        instanciaId,
        eventoId,
        payloadCru,
      );
    }
  }
}

type EventoDeMensagem = Extract<EventoZapi, { tipo: "mensagem" }>;

/**
 * Grava uma mensagem (de entrada, ou de saída digitada no celular da empresa) e copia a mídia.
 * Um caminho só para a mensagem com telefone e para a do celular achada pelo lid.
 */
async function gravarMensagem(
  evento: EventoDeMensagem,
  instanciaId: string,
  eventoId: string,
  payloadCru?: unknown,
): Promise<Resposta> {
  // Eco de envio feito pela tela: o Z-API pode avisar o "fromMe" antes de
  // o consumidor gravar o zapi_message_id na mensagem pendente. Completa a
  // pendente em vez de criar uma segunda cópia na conversa.
  if (evento.deMim && evento.texto) {
    const completada = await completarPendente(
      instanciaId,
      evento.telefone,
      evento.texto,
      evento.messageId,
    );
    if (completada) return { mensagem: { duplicada: false, completou_pendente: completada } };
  }
  // O evento cru já está em whatsapp_webhook_eventos; na mensagem fica o
  // ponteiro. Fora da chamada para o objeto dela não ter chave aninhada —
  // senão tests/rpc-assinaturas desiste de conferir os parâmetros.
  // Campos de Click-to-WhatsApp entram planos, só quando existem:
  // canal_origem, tipo_origem, anuncio_id, anuncio_titulo, anuncio_corpo,
  // anuncio_link, ctwa_clid e entry_point. O banco usa para a origem do lead,
  // o catálogo de anúncios e o aviso da equipe. camposDeOrigem nunca lança e
  // devolve {} sem sinal: faltar campo não atrapalha o recebimento.
  const ponteiro = {
    fonte: "whatsapp_webhook_eventos",
    chave: `msg:${evento.messageId}`,
    ...(evento.deMim ? {} : camposDeOrigem(payloadCru)),
  };
  const { data, error } = await (supabaseAdmin.rpc as any)("whatsapp_registrar_mensagem", {
    p_instancia_id: instanciaId,
    p_zapi_message_id: evento.messageId,
    p_telefone: evento.telefone,
    // fromMe sem fromApi: digitada no celular da empresa. É saída, e nunca
    // vira lead (a função do banco só abre lead para 'entrada').
    p_direcao: evento.deMim ? "saida" : "entrada",
    p_tipo: evento.tipoMensagem,
    p_texto: evento.texto,
    p_legenda: evento.legenda,
    p_media_url: evento.midia?.url ?? null,
    p_nome_contato: evento.deMim ? null : evento.nome,
    p_payload: ponteiro,
    p_momento: evento.momento?.toISOString() ?? null,
    // Mensagem de modelo (template de empresa) é automação, não gente:
    // entra na caixa, mas não abre lead nem atendimento.
    p_origem: evento.deModelo ? "automacao" : undefined,
  });
  if (error) throw new Error(error.message);

  const gravada = data as {
    duplicada: boolean;
    mensagem_id?: string;
    conversa_id?: string;
    cliente_id?: string | null;
    os_id?: string | null;
    lead_criado?: boolean;
  };
  if (!gravada.duplicada && gravada.mensagem_id && evento.deMim) {
    // Resposta dada pelo celular da empresa (notifySentByMe).
    await supabaseAdmin
      .from("whatsapp_mensagens")
      .update({ origem: "celular" } as never)
      .eq("id", gravada.mensagem_id);
  }
  // Toque num botão do Pix (ou a mesma frase digitada): "Já paguei", "Ver orçamento",
  // "Falar com a equipe". Acessório: nunca derruba o evento.
  if (!gravada.duplicada && !evento.deMim && evento.texto && gravada.conversa_id) {
    try {
      await reagirAoBotaoDoPix(gravada.conversa_id, evento.texto);
    } catch (e) {
      console.warn("[webhook] reação ao botão do Pix falhou:", e instanceof Error ? e.message : e);
    }
  }
  if (!evento.midia) return { mensagem: gravada };

  // O reenvio do Z-API (23/12/2026). Ele desiste de esperar em uns 5 s e manda o evento de novo; a
  // primeira execução morre no meio da cópia, e a função do banco devolve só `duplicada` ao reenvio.
  // Sair aqui deixava o arquivo só com o link de 30 dias, sem erro nenhum: metade dos arquivos
  // mandados pelo celular da empresa em um mês. O reenvio termina a cópia que ficou pela metade.
  const daMidia = gravada.duplicada ? await mensagemSemCopia(instanciaId, evento.messageId) : gravada;
  if (!daMidia?.mensagem_id || !daMidia.conversa_id) return { mensagem: gravada };

  // A mensagem já está gravada com o link do Z-API. Guardar a cópia é
  // bônus: se falhar, a mensagem fica e o motivo vai para a mensagem, para
  // o evento, para o log e para a resposta.
  const ctx = {
    instanciaId,
    mensagemId: daMidia.mensagem_id,
    conversaId: daMidia.conversa_id,
    clienteId: daMidia.cliente_id ?? null,
    osId: daMidia.os_id ?? null,
  };
  try {
    const copia = await guardarMidia(evento.midia, ctx);
    if (!evento.deMim) await anexarComprovante(ctx.conversaId, copia.caminho, evento.midia);
    return { mensagem: gravada, midia: copia.reaproveitada ? "reaproveitada" : "guardada" };
  } catch (e) {
    const motivo = e instanceof Error ? e.message : String(e);
    await registrarFalhaDeMidia(motivo, { ...ctx, eventoId, midia: evento.midia });
    return { mensagem: gravada, midia_erro: motivo };
  }
}

/** A mensagem já gravada que ainda não tem cópia nossa do arquivo; `null` quando não há o que terminar. */
async function mensagemSemCopia(
  instanciaId: string,
  messageId: string,
): Promise<{ mensagem_id: string; conversa_id: string; cliente_id: string | null; os_id: string | null } | null> {
  const { data, error } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .select("id, conversa_id, cliente_id, os_id")
    .eq("instancia_id", instanciaId)
    .eq("zapi_message_id", messageId)
    .is("storage_path", null)
    .maybeSingle();
  if (error) {
    // Não derruba o reenvio: a varredura de arquivos sem cópia passa depois.
    console.warn("[webhook] não deu para achar a mensagem do reenvio:", error.message);
    return null;
  }
  if (!data) return null;
  return { mensagem_id: data.id, conversa_id: data.conversa_id, cliente_id: data.cliente_id, os_id: data.os_id };
}

/**
 * Comprovante do sinal (27/10/2026): imagem ou PDF que o CLIENTE manda numa conversa cujo orçamento
 * pediu o Pix vira anexo do orçamento. Acessório: nunca derruba o evento.
 */
async function anexarComprovante(conversaId: string, caminho: string, midia: Midia): Promise<void> {
  const { error } = await supabaseAdmin.rpc("anexar_comprovante_recebido" as never, {
    p_conversa_id: conversaId,
    p_caminho: caminho,
    p_nome: midia.nomeArquivo ?? null,
    p_mime: midia.mimeType ?? null,
    p_tamanho: null,
  } as never);
  if (error) console.warn("[webhook] comprovante não anexado:", error.message);
}

/**
 * O cliente tocou num botão do Pix do sinal (27/10/2026). O texto da resposta é o rótulo do botão.
 * Responde na hora, sem autor (chave `auto:`), e deixa rastro no orçamento. Só age quando há um
 * orçamento esperando o sinal nessa conversa: o mesmo "Falar com a equipe" digitado fora disso
 * é conversa normal e segue para a caixa.
 */
async function reagirAoBotaoDoPix(conversaId: string, texto: string): Promise<void> {
  const { acaoDoBotaoDoPix, RESPOSTAS_DO_PIX } = await import("@/domain/pagamento/botoes-do-pix");
  const acao = acaoDoBotaoDoPix(texto);
  if (!acao) return;
  const { data: orc } = await (supabaseAdmin.rpc as any)("orcamento_do_pix_da_conversa", { p_conversa_id: conversaId });
  const o = orc as { id: string; numero: number; token: string | null; cliente_id: string | null } | null;
  if (!o) return;

  const origem = process.env.PUBLIC_APP_URL || "https://bexprint.com.br";
  const link = o.token ? `${origem}/orcamento-publico/${o.token}` : null;
  const { enfileirarMensagem } = await import("./whatsapp-fila.server");
  await enfileirarMensagem(supabaseAdmin, {
    conversaId,
    usuarioId: null,
    texto: RESPOSTAS_DO_PIX[acao]({ numero: o.numero, link }),
    origem: `pix_botao_${acao}`,
  });
  if (acao === "equipe") {
    // A IA não responde mais: a conversa vira atendimento humano.
    await supabaseAdmin.from("whatsapp_conversas").update({ modo: "humano" } as never).eq("id", conversaId);
  }
  await supabaseAdmin.from("eventos_negocio").insert({
    entidade: "orcamento",
    entidade_id: o.id,
    cliente_id: o.cliente_id,
    tipo: `cliente_tocou_${acao}`,
    titulo:
      acao === "paguei" ? "O cliente diz que já pagou o Pix" : acao === "equipe" ? "O cliente pediu a equipe" : "O cliente pediu o orçamento de novo",
    descricao: texto,
  } as never);
}

/** Procura a saída pendente (mesmo texto, mesma conversa, últimos 60 s) e a completa. */
async function completarPendente(
  instanciaId: string,
  telefone: string,
  texto: string,
  messageId: string,
): Promise<string | null> {
  const desde = new Date(Date.now() - 60_000).toISOString();
  const { data } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .select("id, conversa:whatsapp_conversas!whatsapp_mensagens_conversa_id_fkey(telefone)")
    .eq("instancia_id", instanciaId)
    .eq("direcao", "saida")
    .eq("status", "pendente")
    .eq("texto", texto)
    .is("zapi_message_id", null)
    .gte("created_at", desde)
    .order("created_at", { ascending: true })
    .limit(5);
  const fim = (t: string | null | undefined) => (t ?? "").replace(/\D/g, "").slice(-8);
  const alvo = ((data ?? []) as { id: string; conversa: { telefone: string } | null }[]).find(
    (m) => fim(m.conversa?.telefone) === fim(telefone),
  );
  if (!alvo) return null;
  const { data: feita } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .update({ zapi_message_id: messageId, status: "enviada", enviado_em: new Date().toISOString() })
    .eq("id", alvo.id)
    .is("zapi_message_id", null)
    .select("id");
  return feita && feita.length > 0 ? alvo.id : null;
}

const EXTENSAO: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "audio/ogg": "ogg",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "video/mp4": "mp4",
};

type ContextoDaMidia = {
  instanciaId: string;
  mensagemId: string;
  conversaId: string;
  clienteId: string | null;
  osId: string | null;
};

/** O nome do arquivo no bucket: o original limpo, ou o id da mensagem + extensão. */
function nomeDoArquivo(midia: Midia, tipo: string, mensagemId: string): string {
  const nomeOriginal = midia.nomeArquivo?.replace(/[^\w.-]+/g, "_") ?? null;
  const extensao = nomeOriginal?.includes(".") ? null : (EXTENSAO[tipo] ?? "bin");
  return nomeOriginal ?? `${mensagemId}.${extensao}`;
}

/** O que já existe no bucket para esta conversa: nome e tamanho de cada objeto. */
async function objetosDaConversa(prefixo: string): Promise<{ name: string; size: number }[]> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).list(prefixo, { limit: 1000 });
  if (error) {
    // Sem a lista, o pior que acontece é uma cópia a mais. Fica no log.
    console.warn("[whatsapp-webhook] não deu para listar o bucket", error.message);
    return [];
  }
  return (data ?? []).map((o) => ({
    name: o.name,
    size: Number((o.metadata as { size?: unknown } | null)?.size ?? 0),
  }));
}

/**
 * Copia a mídia do Z-API para o nosso armazenamento. O link deles vale 30
 * dias; arte que o cliente mandou no WhatsApp não pode sumir do histórico da
 * OS um mês depois.
 *
 * IDEMPOTENTE. Antes de baixar, lista `${instancia}/${conversa}/` no bucket: um
 * objeto com o mesmo nome e o mesmo tamanho é reaproveitado — nada de
 * segunda cópia quando a primeira tentativa subiu o arquivo e falhou depois
 * (foi o caso do PDF de 06/10/2026: 977.421 bytes no bucket, zero linhas em
 * `arquivos`). Se o link do Z-API já venceu e o objeto existe, vale o objeto.
 */
async function guardarMidia(
  midia: Midia,
  ctx: ContextoDaMidia,
): Promise<{ caminho: string; reaproveitada: boolean }> {
  if (!/^https:\/\//i.test(midia.url)) throw new Error("link de mídia não é https");

  const prefixo = `${ctx.instanciaId}/${ctx.conversaId}`;
  const existentes = await objetosDaConversa(prefixo);

  let resposta: Response | null = null;
  let erroDoLink: string;
  try {
    const r = await fetch(midia.url);
    if (r.ok) resposta = r;
    erroDoLink = `Z-API devolveu ${r.status} ao baixar a mídia`;
  } catch (e) {
    erroDoLink = `falha de rede ao baixar a mídia: ${e instanceof Error ? e.message : String(e)}`;
  }

  const tipo = (
    midia.mimeType ??
    resposta?.headers.get("content-type") ??
    "application/octet-stream"
  )
    .split(";")[0]
    .trim();
  const nome = nomeDoArquivo(midia, tipo, ctx.mensagemId);
  const candidato = existentes.find((o) => o.name.endsWith(`-${nome}`)) ?? null;

  let caminho: string;
  let tamanho: number;
  let reaproveitada = false;

  if (!resposta) {
    if (!candidato) throw new Error(erroDoLink);
    caminho = `${prefixo}/${candidato.name}`;
    tamanho = candidato.size;
    reaproveitada = true;
  } else {
    const declarado = Number(resposta.headers.get("content-length") ?? 0);
    if (declarado > LIMITE_MIDIA_BYTES) throw new Error("mídia acima de 45 MB — ficou só o link");
    if (candidato && declarado > 0 && candidato.size === declarado) {
      // Mesmo nome, mesmo tamanho: é a cópia da tentativa anterior.
      caminho = `${prefixo}/${candidato.name}`;
      tamanho = candidato.size;
      reaproveitada = true;
    } else {
      const corpo = await resposta.arrayBuffer();
      if (corpo.byteLength > LIMITE_MIDIA_BYTES) {
        throw new Error("mídia acima de 45 MB — ficou só o link");
      }
      if (candidato && candidato.size === corpo.byteLength) {
        caminho = `${prefixo}/${candidato.name}`;
        tamanho = candidato.size;
        reaproveitada = true;
      } else {
        caminho = `${prefixo}/${Date.now()}-${nome}`;
        tamanho = corpo.byteLength;
        const { error: erroUpload } = await supabaseAdmin.storage
          .from(BUCKET)
          .upload(caminho, corpo, { contentType: tipo, upsert: false });
        if (erroUpload) throw new Error(erroUpload.message);
      }
    }
  }

  // A linha de `arquivos` também é reaproveitada: uma por caminho.
  const { data: jaRegistrado, error: erroBusca } = await supabaseAdmin
    .from("arquivos")
    .select("id")
    .eq("bucket", BUCKET)
    .eq("caminho", caminho)
    .limit(1)
    .maybeSingle();
  if (erroBusca) throw new Error(erroBusca.message);

  let arquivoId = (jaRegistrado as { id: string } | null)?.id ?? null;
  if (!arquivoId) {
    const { data: arquivo, error: erroArquivo } = await supabaseAdmin
      .from("arquivos")
      .insert({
        nome,
        caminho,
        bucket: BUCKET,
        mime_type: tipo,
        tamanho_bytes: tamanho,
        cliente_id: ctx.clienteId,
        os_id: ctx.osId,
        conversa_id: ctx.conversaId,
      } as never)
      .select("id")
      .single();
    if (erroArquivo) throw new Error(erroArquivo.message);
    arquivoId = (arquivo as { id: string }).id;
  }

  const { error: erroMensagem } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .update({ storage_bucket: BUCKET, storage_path: caminho, arquivo_id: arquivoId, erro: null })
    .eq("id", ctx.mensagemId);
  if (erroMensagem) throw new Error(erroMensagem.message);

  return { caminho, reaproveitada };
}

/**
 * Copia para o nosso armazenamento a mídia de UMA mensagem que ficou só com o
 * link do Z-API (19/10/2026). A conversa pede isso na primeira vez que alguém a
 * abre: duas fotos recebidas em 09/10 e 18/10 ficaram sem cópia e sem erro
 * nenhum, e o link delas vence em 30 dias.
 *
 * Idempotente: reaproveita o que já está no bucket (ver `guardarMidia`). Não
 * insiste em mensagem cuja cópia já falhou — a causa está em `erro` e o
 * "Reprocessar mídia" do Monitor é de quem decide. O nome original do arquivo
 * só existe no evento do webhook; aqui o nome vem do id da mensagem.
 */
export async function arquivarMidiaDaMensagem(
  mensagemId: string,
): Promise<{ ok: true; caminho: string; reaproveitada: boolean } | { ok: false; erro: string }> {
  const { data: m, error } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .select("id, instancia_id, conversa_id, cliente_id, os_id, media_url, storage_path, erro")
    .eq("id", mensagemId)
    .maybeSingle();
  if (error) return { ok: false, erro: `falha ao ler a mensagem: ${error.message}` };
  if (!m) return { ok: false, erro: "mensagem não encontrada" };
  if (m.storage_path) return { ok: true, caminho: m.storage_path, reaproveitada: true };
  if (!m.media_url) return { ok: false, erro: "a mensagem não tem mídia" };
  if (m.erro) return { ok: false, erro: `a cópia já falhou antes: ${m.erro}` };
  if (!m.instancia_id || !m.conversa_id) return { ok: false, erro: "mensagem sem conversa" };

  const ctx: ContextoDaMidia = {
    instanciaId: m.instancia_id,
    mensagemId: m.id,
    conversaId: m.conversa_id,
    clienteId: m.cliente_id ?? null,
    osId: m.os_id ?? null,
  };
  const midia: Midia = { url: m.media_url, mimeType: null, nomeArquivo: null };
  try {
    const copia = await guardarMidia(midia, ctx);
    return { ok: true, ...copia };
  } catch (e) {
    const motivo = e instanceof Error ? e.message : String(e);
    // Sem evento (eventoId vazio): o rastro vai para a mensagem e para o log.
    await registrarFalhaDeMidia(motivo, { ...ctx, eventoId: "", midia });
    return { ok: false, erro: motivo };
  }
}

/**
 * O rastro da cópia que falhou: na mensagem (a conversa mostra o motivo), no
 * evento (o Monitor mostra "processado com falha") e em `whatsapp_logs`.
 * Nenhuma dessas gravações pode derrubar o webhook — a mensagem já entrou.
 */
async function registrarFalhaDeMidia(
  motivo: string,
  ctx: ContextoDaMidia & { eventoId: string; midia: Midia },
): Promise<void> {
  const texto = `cópia da mídia falhou: ${motivo}`;
  const { error: erroMensagem } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .update({ erro: texto })
    .eq("id", ctx.mensagemId);
  if (erroMensagem)
    console.error("[whatsapp-webhook] falha ao anotar o erro na mensagem", erroMensagem.message);

  if (ctx.eventoId) {
    const { error: erroEvento } = await supabaseAdmin
      .from("whatsapp_webhook_eventos")
      .update({ erro: texto })
      .eq("id", ctx.eventoId);
    if (erroEvento)
      console.error("[whatsapp-webhook] falha ao anotar o erro no evento", erroEvento.message);
  }

  const { error: erroLog } = await supabaseAdmin.from("whatsapp_logs").insert({
    tipo: "erro",
    sucesso: false,
    erro: texto,
    instancia_id: ctx.instanciaId,
    conversa_id: ctx.conversaId,
    mensagem_id: ctx.mensagemId,
    request: {
      origem: "webhook_mensagem",
      evento_id: ctx.eventoId,
      media_url: ctx.midia.url,
      nome_arquivo: ctx.midia.nomeArquivo,
      mime_type: ctx.midia.mimeType,
    } as Json,
    response: null,
  });
  if (erroLog) console.error("[whatsapp-webhook] falha ao gravar o log da mídia", erroLog.message);
}

/**
 * Refaz a cópia da mídia de um evento já recebido — a ação "Reprocessar
 * mídia" do Monitor (quem tem whatsapp.manage; a permissão é conferida em
 * `whatsapp-midia.functions.ts`, antes de chegar aqui).
 *
 * Reaproveita o que já está no bucket (ver `guardarMidia`) e, quando dá
 * certo, limpa o erro do evento e da mensagem.
 */
export async function reprocessarMidia(
  eventoId: string,
  opcoes: { anexarComprovante?: boolean } = {},
): Promise<
  | { ok: true; caminho: string; reaproveitada: boolean; mensagem_id: string }
  | { ok: false; erro: string }
> {
  const { data: evento, error: erroEvento } = await supabaseAdmin
    .from("whatsapp_webhook_eventos")
    .select("id, payload")
    .eq("id", eventoId)
    .maybeSingle();
  if (erroEvento) return { ok: false, erro: `falha ao ler o evento: ${erroEvento.message}` };
  if (!evento) return { ok: false, erro: "evento não encontrado" };

  const classificado = classificarEventoZapi(evento.payload);
  if (
    (classificado.tipo !== "mensagem" && classificado.tipo !== "mensagem_do_celular") ||
    !classificado.midia
  ) {
    return { ok: false, erro: "este evento não é uma mensagem com mídia" };
  }

  const { data: instancia, error: erroInstancia } = await supabaseAdmin
    .from("whatsapp_instancias")
    .select("id")
    .eq("zapi_instance_id", classificado.instanceId)
    .maybeSingle();
  if (erroInstancia)
    return { ok: false, erro: `falha ao ler a instância: ${erroInstancia.message}` };
  if (!instancia) return { ok: false, erro: "a instância deste evento não está cadastrada" };

  const { data: mensagem, error: erroMensagem } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .select("id, conversa_id, cliente_id, os_id")
    .eq("instancia_id", instancia.id)
    .eq("zapi_message_id", classificado.messageId)
    .maybeSingle();
  if (erroMensagem) return { ok: false, erro: `falha ao ler a mensagem: ${erroMensagem.message}` };
  if (!mensagem) {
    return {
      ok: false,
      erro: "a mensagem deste evento não está gravada: reenvie o evento pelo Z-API",
    };
  }

  const ctx: ContextoDaMidia = {
    instanciaId: instancia.id,
    mensagemId: mensagem.id,
    conversaId: mensagem.conversa_id,
    clienteId: mensagem.cliente_id ?? null,
    osId: mensagem.os_id ?? null,
  };
  try {
    const copia = await guardarMidia(classificado.midia, ctx);
    if (opcoes.anexarComprovante) await anexarComprovante(ctx.conversaId, copia.caminho, classificado.midia);
    const { error: erroLimpeza } = await supabaseAdmin
      .from("whatsapp_webhook_eventos")
      .update({ erro: null, processado_em: new Date().toISOString() })
      .eq("id", eventoId);
    if (erroLimpeza) {
      return {
        ok: false,
        erro: `a cópia foi feita, mas o evento não foi atualizado: ${erroLimpeza.message}`,
      };
    }
    return { ok: true, ...copia, mensagem_id: mensagem.id };
  } catch (e) {
    const motivo = e instanceof Error ? e.message : String(e);
    await registrarFalhaDeMidia(motivo, { ...ctx, eventoId, midia: classificado.midia });
    return { ok: false, erro: motivo };
  }
}

/** Um arquivo só entra na varredura depois disto: antes, o webhook ainda pode estar copiando. */
const ESPERA_DA_VARREDURA_MS = 5 * 60_000;
/** O link do Z-API vale 30 dias; depois não há de onde copiar. */
const VALIDADE_DO_LINK_MS = 30 * 86_400_000;
/** Comprovante só de mensagem recente: foto antiga não pode virar comprovante de um Pix pedido depois dela. */
const COMPROVANTE_RECENTE_MS = 2 * 3_600_000;
/** O pg_cron espera 60 s; a varredura para de começar cópias bem antes. */
const TEMPO_DA_VARREDURA_MS = 30_000;

/**
 * Termina as cópias que ninguém terminou (23/12/2026): mensagens com link do Z-API, sem cópia nossa e sem
 * erro anotado. Quem chama é POST /api/whatsapp/fotos, a cada meia hora. Não manda mensagem nenhuma: só baixa
 * e guarda. Uma falha fica anotada na mensagem e ela sai desta lista (o "Reprocessar mídia" é de quem decide).
 *
 * O ponto de partida gira a cada rodada: um arquivo que derrubasse a execução antes de anotar o erro
 * travaria, sempre primeiro da fila, todos os que vêm depois dele.
 */
export async function guardarMidiasPendentes(
  limite = 5,
  agora: Date = new Date(),
): Promise<{ guardadas: number; falhas: number; pendentes: number }> {
  const { data, error } = await supabaseAdmin
    .from("whatsapp_mensagens")
    .select("id, zapi_message_id, direcao, created_at")
    .not("media_url", "is", null)
    .is("storage_path", null)
    .is("erro", null)
    .gt("created_at", new Date(agora.getTime() - VALIDADE_DO_LINK_MS).toISOString())
    .lt("created_at", new Date(agora.getTime() - ESPERA_DA_VARREDURA_MS).toISOString())
    .order("created_at", { ascending: true })
    .limit(200);
  if (error) throw new Error(`falha ao listar os arquivos sem cópia: ${error.message}`);
  const fila = data ?? [];
  const resultado = { guardadas: 0, falhas: 0, pendentes: fila.length };
  if (fila.length === 0) return resultado;

  const inicio = Math.floor(agora.getTime() / (30 * 60_000)) % fila.length;
  const daVez = [...fila.slice(inicio), ...fila.slice(0, inicio)].slice(0, limite);
  const comecou = Date.now();
  for (const m of daVez) {
    if (Date.now() - comecou > TEMPO_DA_VARREDURA_MS) break;
    // Pelo evento, o arquivo fica com o nome original; sem evento, com o id da mensagem.
    const { data: evento } = m.zapi_message_id
      ? await supabaseAdmin
          .from("whatsapp_webhook_eventos")
          .select("id")
          .eq("provedor", "zapi")
          .eq("external_id", `msg:${m.zapi_message_id}`)
          .maybeSingle()
      : { data: null };
    const recente = agora.getTime() - new Date(m.created_at).getTime() < COMPROVANTE_RECENTE_MS;
    const r = evento
      ? await reprocessarMidia(evento.id, { anexarComprovante: m.direcao === "entrada" && recente })
      : await arquivarMidiaDaMensagem(m.id);
    if (r.ok) resultado.guardadas += 1;
    else resultado.falhas += 1;
  }
  return resultado;
}
