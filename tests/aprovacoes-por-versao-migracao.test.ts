import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PASTA_MIGRACOES,
  cabecalhoDa,
  corpoDa,
  lerDoc,
  lerMigracao,
  md5,
  semComentarios,
} from "./apoio/corpo-da-funcao";

/**
 * Aprovações por versão e pedido de nova aprovação (16/12/2026): o contrato das duas migrações, lido como TEXTO.
 * O SQL de verdade rodou num Postgres 16 local montado com o texto vivo das funções (docs/ensaio-aprovacoes-por-versao,
 * `bash docs/ensaio-aprovacoes-por-versao/rodar.sh`); a carga retroativa foi conferida no banco vivo só com SELECT.
 */
const A_NOME = "20261216100000_aprovacoes_por_versao.sql";
const B_NOME = "20261216110000_pedir_nova_aprovacao_do_orcamento.sql";
const A = lerMigracao(A_NOME);
const B = lerMigracao(B_NOME);
const codA = semComentarios(A);
const codB = semComentarios(B);
const doc = lerDoc("ensaio-aprovacoes-por-versao-e-nova-aprovacao.md");
const base = readFileSync("docs/ensaio-aprovacoes-por-versao/base.sql", "utf8");
const ensaio = readFileSync("docs/ensaio-aprovacoes-por-versao/ensaio.sql", "utf8");

const MD5_DO_ENSAIO: Record<string, [string, string]> = {
  "tg_orcamento_aprovacoes_imutavel(": [A, "faccb13133affd4eb3a027d35d446d48"],
  "_orcamento_registrar_aprovacao(": [A, "7cdd9a9a8d2c714d21809b1af0dc19bc"],
  "tg_orcamento_congela_versao(": [A, "46e16a748c78c3e091193db6594394c0"],
  "aprovar_orcamento(": [A, "bb150200e9657a27a242ad664542cf2c"],
  "orcamento_historico_de_versoes(": [A, "ffcdec179dca1e71232cd8b20564788e"],
  "_orcamento_criar_versao(": [B, "39add3f25e55aed0af43edeab6ce70c7"],
  "orcamento_congelar_versao(": [B, "558f6f79138a45ee3f5492f88c6f1029"],
  "tg_orcamento_transicao_de_status(": [B, "41c90e1fface813ee34b68cdd8a0ad8c"],
  "pedir_nova_aprovacao_do_orcamento(": [B, "27ccb71d8ebbbfecd7d88dac32ad7805"],
};

describe("arquivos, ordem e estado", () => {
  it("prefixos únicos, A antes de B, depois da última migração, cada uma numa transação", () => {
    const todas = readdirSync(PASTA_MIGRACOES).sort();
    expect(todas.filter((n) => n.startsWith("20261216100000_"))).toEqual([A_NOME]);
    expect(todas.filter((n) => n.startsWith("20261216110000_"))).toEqual([B_NOME]);
    // A antes de B, e as duas depois da última migração que existia quando foram escritas (20261210100000).
    expect(todas.indexOf(A_NOME)).toBeGreaterThan(
      todas.indexOf("20261210100000_adesivo_impresso_nome_do_produto.sql"),
    );
    expect(todas.indexOf(B_NOME)).toBe(todas.indexOf(A_NOME) + 1);
    for (const [sql, cod] of [
      [A, codA],
      [B, codB],
    ]) {
      expect(cod).toMatch(/^\s*BEGIN;/m);
      expect(sql.trimEnd().endsWith("COMMIT;")).toBe(true);
    }
    expect(B).toContain("APLICADA no banco vivo em 16/12/2026");
    expect(B).not.toContain("NÃO APLICADA");
    expect(A).toContain("APLICADA no banco vivo em 16/12/2026");
    expect(A).not.toContain("NÃO APLICADA");
    expect(codB).toContain("falta a 20261216100000_aprovacoes_por_versao: aplicar antes");
  });

  it("cada troca de função viva é guardada pelo md5 do corpo lido no banco vivo em 16/12/2026", () => {
    for (const [cod, nome, vivo] of [
      [codA, "tg_orcamento_congela_versao()", "16098a54f9fd7b3874894946c7f414ca"],
      [codA, "aprovar_orcamento(uuid, uuid, text)", "7450496e16203d717b4abe1687e59571"],
      [codA, "orcamento_historico_de_versoes(uuid)", "676b8c35c23fc2cdff16aac6465d83fb"],
      [codB, "tg_orcamento_transicao_de_status()", "6fd2641403555597c23577822c6d8340"],
      [
        codB,
        "orcamento_congelar_versao(public.orcamentos, boolean, uuid)",
        "f1c960fb85d980cd2e91f08b6a378177",
      ],
      [codB, "orcamento_diferenca_da_versao(uuid)", "a3adca59f8e56921fb9bb6f5aad79db0"],
    ] as const) {
      expect(cod).toContain(`'public.${nome}'::regprocedure`);
      expect(cod).toContain(`'${vivo}'`);
    }
    // O banco do ensaio tem o mesmo texto vivo: base.sql confere os mesmos md5.
    for (const vivo of [
      "16098a54f9fd7b3874894946c7f414ca",
      "7450496e16203d717b4abe1687e59571",
      "676b8c35c23fc2cdff16aac6465d83fb",
      "6fd2641403555597c23577822c6d8340",
      "f1c960fb85d980cd2e91f08b6a378177",
      "a3adca59f8e56921fb9bb6f5aad79db0",
    ]) {
      expect(base).toContain(vivo);
    }
  });

  it("os corpos são os que rodaram no ensaio local (md5 impresso pelo Postgres)", () => {
    for (const [assinatura, [sql, esperado]] of Object.entries(MD5_DO_ENSAIO)) {
      expect(md5(corpoDa(sql, assinatura)), assinatura).toBe(esperado);
      expect(doc, assinatura).toContain(esperado);
    }
  });

  it("toda função nova ou trocada é SECURITY DEFINER com search_path fixo, e as internas fecham anon e authenticated", () => {
    for (const assinatura of [
      "_orcamento_registrar_aprovacao(",
      "tg_orcamento_congela_versao(",
      "aprovar_orcamento(",
      "orcamento_historico_de_versoes(",
    ]) {
      expect(cabecalhoDa(A, assinatura), assinatura).toMatch(
        /SECURITY DEFINER[\s\S]*SET search_path TO 'public'/,
      );
    }
    for (const assinatura of [
      "_orcamento_criar_versao(",
      "orcamento_congelar_versao(",
      "tg_orcamento_transicao_de_status(",
      "pedir_nova_aprovacao_do_orcamento(",
    ]) {
      expect(cabecalhoDa(B, assinatura), assinatura).toMatch(
        /SECURITY DEFINER[\s\S]*SET search_path TO 'public'/,
      );
    }
    expect(codA).toContain(
      "REVOKE ALL ON FUNCTION public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text) FROM PUBLIC, anon, authenticated;",
    );
    expect(codB).toContain(
      "REVOKE ALL ON FUNCTION public._orcamento_criar_versao(public.orcamentos, boolean, uuid) FROM PUBLIC, anon, authenticated;",
    );
    expect(codB).toContain(
      "REVOKE ALL ON FUNCTION public.pedir_nova_aprovacao_do_orcamento(uuid, text) FROM PUBLIC, anon, authenticated;",
    );
    expect(codB).toContain(
      "GRANT EXECUTE ON FUNCTION public.pedir_nova_aprovacao_do_orcamento(uuid, text) TO authenticated, service_role;",
    );
    expect(codA).toContain(
      "has_function_privilege('anon', 'public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text)', 'EXECUTE')",
    );
    expect(codB).toContain(
      "has_function_privilege('anon', 'public.pedir_nova_aprovacao_do_orcamento(uuid, text)', 'EXECUTE')",
    );
  });
});

describe("A: o registro de aprovações", () => {
  it("uma linha por versão, com valor e data; ninguém grava pela API; não se altera nem se apaga", () => {
    expect(codA).toContain("CONSTRAINT orcamento_aprovacoes_uma_por_versao UNIQUE (versao_id)");
    expect(codA).toContain(
      "versao_id uuid NOT NULL REFERENCES public.orcamento_versoes(id) ON DELETE RESTRICT",
    );
    expect(codA).toContain("valor_aprovado numeric NOT NULL");
    expect(codA).toContain("CHECK (aprovada_em IS NOT NULL OR origem = 'carga_retroativa')");
    expect(codA).toContain("ALTER TABLE public.orcamento_aprovacoes ENABLE ROW LEVEL SECURITY;");
    expect(codA).toContain("FOR SELECT USING (public.can_see_prices((SELECT auth.uid())));");
    expect(codA).toContain(
      "REVOKE ALL ON public.orcamento_aprovacoes FROM PUBLIC, anon, authenticated;",
    );
    expect(codA).toContain(
      "GRANT SELECT ON public.orcamento_aprovacoes TO authenticated, service_role;",
    );
    expect(codA).toContain("BEFORE UPDATE OR DELETE ON public.orcamento_aprovacoes");
    expect(codA).toContain("BEFORE TRUNCATE ON public.orcamento_aprovacoes");
    expect(codA).not.toMatch(/GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*orcamento_aprovacoes/);
  });

  it("a escritora só insere: já registrada, devolve a que existe sem tocá-la", () => {
    const corpo = corpoDa(A, "_orcamento_registrar_aprovacao(");
    expect(corpo).toContain("ON CONFLICT (versao_id) DO NOTHING");
    expect(corpo).not.toMatch(/\bUPDATE\b|\bDELETE\b/);
  });

  it("o gatilho de status registra toda aprovação, de qualquer porta, e reconhece o link pelo nome e data gravados juntos", () => {
    const corpo = corpoDa(A, "tg_orcamento_congela_versao(");
    expect(corpo).toContain(
      "v_id := public.orcamento_congelar_versao(NEW, v_aprovando, auth.uid());",
    );
    expect(corpo).toContain("PERFORM public._orcamento_registrar_aprovacao(");
    expect(corpo).toContain("NEW.aprovado_em IS DISTINCT FROM OLD.aprovado_em");
  });

  it("aprovar_orcamento: escolhe a versão pela conta do envio e nunca mais carimba a última sem conferir (o defeito do 217)", () => {
    const vivo = corpoDa(base, "aprovar_orcamento(");
    expect(vivo).toContain("UPDATE public.orcamento_versoes SET status='aprovada'");
    const novo = corpoDa(A, "aprovar_orcamento(");
    expect(novo).not.toContain("UPDATE public.orcamento_versoes");
    expect(novo).not.toContain("ORDER BY numero_versao DESC LIMIT 1");
    expect(novo).toContain("v_versao := public.orcamento_congelar_versao(v_orc, true, v_uid);");
    expect(novo).toContain(
      "public._orcamento_registrar_aprovacao(v_versao, 'equipe', v_uid, NULL, p_observacao)",
    );
    expect(novo).toContain("USING DETAIL = 'versao_divergente'");
    // As guardas de antes continuam iguais.
    for (const g of [
      "'ja_aprovado', true",
      "USING DETAIL = 'tem_os'",
      "USING DETAIL = 'origem_invalida'",
      "public.require_permission('orcamentos.approve')",
    ]) {
      expect(novo, g).toContain(g);
      expect(vivo, g).toContain(g);
    }
    expect(novo.indexOf("_orcamento_registrar_aprovacao")).toBeLessThan(
      novo.indexOf("UPDATE public.orcamentos SET status='aprovado'"),
    );
  });

  it("o histórico lê a aprovação do registro e não chama de aprovada a versão sem aprovação própria", () => {
    const corpo = corpoDa(A, "orcamento_historico_de_versoes(");
    expect(corpo).toContain("LEFT JOIN public.orcamento_aprovacoes a ON a.versao_id = v.id");
    expect(corpo).toContain("'aprovada_em', a.aprovada_em");
    expect(corpo).toContain("WHEN v.status = 'aprovada' THEN 'enviada'");
    expect(corpo).toContain(
      "'marca_de_aprovacao_sem_aprovacao', v.status = 'aprovada' AND a.id IS NULL",
    );
    expect(corpo).toContain("e.tipo = 'nova_aprovacao_solicitada'");
    expect(corpo).toContain("public.can_see_prices(v_uid)");
  });

  it("carga retroativa: data, autor e valor como estavam; a marca do mesmo instante de uma versão seguinte fica de fora", () => {
    const carga = codA.slice(
      codA.indexOf("INSERT INTO public.orcamento_aprovacoes"),
      codA.indexOf("DO $v$"),
    );
    expect(carga).toContain(
      "SELECT v.orcamento_id, v.id, v.numero_versao, v.valor_total, v.aprovada_em,",
    );
    expect(carga).toContain("w.numero_versao > v.numero_versao AND w.aprovada_em = v.aprovada_em");
    expect(carga).toContain("'carga_retroativa'");
    expect(carga).toContain("e.created_at = v.aprovada_em");
    expect(carga).toContain("abs(extract(epoch FROM (v.aprovada_em - o.aprovado_em))) < 5");
    // Fora a carga, nada escreve em tabela que já existia.
    const fora = codA
      .replace(/AS \$(function|f)\$[\s\S]*?\$(function|f)\$/g, "")
      .replace(carga, "");
    expect(fora).not.toMatch(
      /\bUPDATE\s+public\.|\bDELETE\s+FROM\b|\bINSERT\s+INTO\s+public\.(orcamento_versoes|orcamentos|eventos_negocio)\b/i,
    );
  });

  it("confere no fim que versões, orçamentos e eventos ficaram idênticos e que nenhuma aprovação vigente se perdeu", () => {
    expect(codA).toContain("RAISE EXCEPTION 'a carga alterou orcamento_versoes'");
    expect(codA).toContain("RAISE EXCEPTION 'a carga alterou orcamentos'");
    expect(codA).toContain("RAISE EXCEPTION 'a carga alterou eventos_negocio'");
    expect(codA).toContain("orçamentos com versão aprovada ficaram sem aprovação no registro");
    expect(codA).toContain("aprovações da carga com data, valor ou versão diferente da versão");
  });
});

describe("B: pedir nova aprovação", () => {
  const rpc = corpoDa(B, "pedir_nova_aprovacao_do_orcamento(");

  it("a criação de versão é a mesma de antes, só mudou de lugar (não duplica SQL)", () => {
    const vivo = corpoDa(base, "orcamento_congelar_versao(");
    const insertVivo = vivo.slice(
      vivo.indexOf("INSERT INTO public.orcamento_versoes"),
      vivo.indexOf("FROM jsonb_array_elements(v_itens) e;") + 37,
    );
    const criar = corpoDa(B, "_orcamento_criar_versao(");
    const junto = (t: string) => t.replace(/\s+/g, " ");
    expect(
      junto(criar.replaceAll("v_numero", "coalesce(v_ultima.numero_versao, 0) + 1")),
    ).toContain(junto(insertVivo));
    const congelar = corpoDa(B, "orcamento_congelar_versao(");
    expect(congelar).toContain(
      "v_id := public._orcamento_criar_versao(p_orc, p_aprovando, p_uid);",
    );
    expect(congelar).not.toContain("INSERT INTO");
    // O ramo "conteúdo igual" e a comparação são os de antes, letra por letra.
    expect(congelar.slice(0, congelar.indexOf("  ELSE\n"))).toBe(
      vivo.slice(0, vivo.indexOf("  ELSE\n")),
    );
    expect(rpc).toContain("v_nova := public._orcamento_criar_versao(v_orc, false, v_uid);");
  });

  it("a trava de transição só abre aprovado para enviado com a marca DESTE orçamento, nesta transação", () => {
    const trava = corpoDa(B, "tg_orcamento_transicao_de_status(");
    expect(trava).toContain("IF OLD.status::text = 'aprovado' AND NEW.status::text = 'enviado'");
    expect(trava).toContain(
      "current_setting('bex.nova_aprovacao_do_orcamento', true) IS NOT DISTINCT FROM NEW.id::text",
    );
    expect(trava).toContain("USING ERRCODE = 'OR001'");
    expect(codB).not.toContain("CREATE OR REPLACE FUNCTION public.orcamento_transicao_permitida");
    expect(codB).toContain("IF public.orcamento_transicao_permitida('aprovado', 'enviado') THEN");
    expect(rpc).toContain(
      "PERFORM set_config('bex.nova_aprovacao_do_orcamento', p_orcamento_id::text, true);",
    );
    expect(rpc).toContain("PERFORM set_config('bex.nova_aprovacao_do_orcamento', '', true);");
  });

  it("valida sessão, permissão de enviar OU criar, situação aprovada e ausência de OS", () => {
    expect(rpc).toContain("IF v_uid IS NULL THEN");
    expect(rpc).toContain(
      "IF NOT (public.has_permission(v_uid, 'orcamentos.send') OR public.has_permission(v_uid, 'orcamentos.create')) THEN",
    );
    expect(rpc).toContain("USING ERRCODE = '42501', DETAIL = 'sem_permissao'");
    expect(rpc).toContain("IF v_orc.os_id IS NOT NULL OR v_orc.status::text = 'convertido' THEN");
    expect(rpc).toContain("USING DETAIL = 'tem_os'");
    expect(rpc).toContain("IF v_orc.status::text <> 'aprovado' THEN");
  });

  it("compara pela mesma conta de orcamento_diferenca_da_versao, contra a versão aprovada; sem diferença não reabre", () => {
    const dif = corpoDa(base, "orcamento_diferenca_da_versao(");
    expect(dif).toContain(
      "public.orcamento_retrato_diferencas(v_ultima.snapshot, jsonb_build_object(",
    );
    expect(dif).toContain("public.jsonb_sem_custo(to_jsonb(o) - 'token_publico' - 'aprovado_ip')");
    expect(dif).toContain("'itens', public.orcamento_itens_para_versao(p_orcamento)));");
    expect(rpc).toContain(
      "v_dif := public.orcamento_retrato_diferencas(v_aprovada.snapshot, jsonb_build_object(",
    );
    expect(rpc).toContain(
      "'orcamento', public.jsonb_sem_custo(to_jsonb(v_orc) - 'token_publico' - 'aprovado_ip'),",
    );
    expect(rpc).toContain("'itens', public.orcamento_itens_para_versao(v_orc.id)));");
    expect(rpc).toContain("jsonb_array_length(coalesce(v_dif->'termos', '[]'::jsonb)) > 0");
    expect(rpc).toContain("'sem_mudanca', true");
    expect(rpc.indexOf("'sem_mudanca', true")).toBeLessThan(rpc.indexOf("_orcamento_criar_versao"));
  });

  it("a versão nova nasce antes da troca de status; a troca grava validade de hoje e tira a aprovação vigente", () => {
    expect(rpc.indexOf("_orcamento_criar_versao")).toBeLessThan(
      rpc.indexOf("SET status = 'enviado'"),
    );
    expect(rpc).toContain(
      "SET status = 'enviado', enviado_em = v_orc.enviado_em, versao_aprovada_id = NULL",
    );
    expect(rpc).toContain("v_orc.enviado_em := now();");
    expect(rpc).toContain(
      "UPDATE public.orcamento_versoes SET enviada_em = NULL WHERE id = v_nova AND created_at = now();",
    );
    expect(rpc).toContain("USING DETAIL = 'versao_inesperada'");
  });

  it("grava o evento próprio com tudo o que foi pedido e não manda mensagem a ninguém", () => {
    expect(rpc).toContain(
      "'nova_aprovacao_solicitada', 'Nova aprovação pedida ao cliente', v_obs,",
    );
    for (const chave of [
      "'numero_versao', v_aprovada.numero_versao",
      "'valor_aprovado', v_aprovada.valor_total",
      "'numero_versao', v_nova_num",
      "'valor_novo', v_orc.valor_total",
      "'o_que_mudou', v_dif",
      "'mensagem_ao_cliente', false",
    ]) {
      expect(rpc, chave).toContain(chave);
    }
    expect(rpc).toContain("v_uid);");
    expect(codB).not.toMatch(/enfileirar_notificacao|notificacoes_fila|whatsapp|net\.http_post/i);
  });

  it("devolve a versão nova e os dois valores, estes só para quem vê preço", () => {
    expect(rpc).toContain("'versao_nova', v_nova_num");
    expect(rpc).toContain(
      "'valor_aprovado_anterior', CASE WHEN v_ve_preco THEN v_aprovada.valor_total END",
    );
    expect(rpc).toContain("'valor_novo', CASE WHEN v_ve_preco THEN v_orc.valor_total END");
  });

  it("renovar_orcamento_vencido fica como está", () => {
    expect(A + B).not.toContain("CREATE OR REPLACE FUNCTION public.renovar_orcamento_vencido");
  });
});

describe("o ensaio cobre os casos pedidos", () => {
  it("cada cenário do pedido tem asserção que derruba o ensaio", () => {
    for (const t of [
      "T1:",
      "T2:",
      "T3:",
      "T4:",
      "T5:",
      "T6:",
      "T7:",
      "T8:",
      "T9:",
      "T10:",
      "OK carga",
      "V1 do 217 ainda mostra aprovação",
    ]) {
      expect(ensaio, t).toContain(t);
    }
    expect(ensaio).toContain("\\set ON_ERROR_STOP on");
  });
});
