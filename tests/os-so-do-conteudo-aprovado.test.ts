import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  RAIZ,
  cabecalhoDa,
  corpoDa,
  lerMigracao,
  md5,
  semComentarios,
} from "./apoio/corpo-da-funcao";

/**
 * A OS só nasce do conteúdo que o cliente aprovou (22/12/2026). O contrato da migração é lido como texto; os cenários de
 * verdade (igual converte, trocado com o mesmo total é recusado, nova aprovação libera, sem OS duplicada) rodam num
 * Postgres 16 descartável, com o texto vivo das funções, onde ele existir.
 */
const NOME = "20261222150000_os_so_do_conteudo_aprovado.sql";
const SQL = lerMigracao(NOME);
const COD = semComentarios(SQL);
const PASTA = "docs/ensaio-conversao-conteudo-aprovado";
const VIVA = readFileSync(`${PASTA}/converter-viva.sql`, "utf8");
const DESFAZER = readFileSync(`${PASTA}/desfazer.sql`, "utf8");
const entre = (t: string, tag: string) => t.split(`$${tag}$`)[1];

describe("a migração", () => {
  it("roda numa transação e para se alguma função viva mudou", () => {
    expect(COD).toMatch(/^\s*BEGIN;/m);
    expect(SQL.trimEnd().endsWith("COMMIT;")).toBe(true);
    expect(md5(corpoDa(VIVA, "converter_orcamento_em_os("))).toBe(
      "8c20377f4b69424aa21e1d0251bec075",
    );
    expect(md5(corpoDa(VIVA, "converter_orcamento_3d_em_os("))).toBe(
      "846c9dd95eb7405b7cfd3e8dce7f3ef5",
    );
    expect(COD).toContain("'8c20377f4b69424aa21e1d0251bec075'");
    expect(COD).toContain("'846c9dd95eb7405b7cfd3e8dce7f3ef5'");
  });

  it("troca só o bloco (a2), depois da trava contra OS duplicada, e o desfazer é o inverso exato", () => {
    const vivo = corpoDa(VIVA, "converter_orcamento_em_os(");
    const de = entre(SQL, "de");
    const para = entre(SQL, "para");
    expect(vivo.split(de)).toHaveLength(2);
    const novo = vivo.replace(de, () => para);
    expect(COD).toContain(`'${md5(novo)}'`);
    const confere = novo.indexOf("_orcamento_exigir_conteudo_aprovado(v_orc)");
    expect(novo.indexOf("FOR UPDATE")).toBeLessThan(confere);
    expect(novo.indexOf("'idempotent', true")).toBeLessThan(confere);
    expect(confere).toBeLessThan(novo.indexOf("INSERT INTO public.ordens_servico"));
    expect(entre(DESFAZER, "de")).toBe(para);
    expect(entre(DESFAZER, "para")).toBe(de);
  });

  it("usa o versionamento que já existe e não altera nenhuma linha", () => {
    const regra = corpoDa(SQL, "_orcamento_exigir_conteudo_aprovado(");
    expect(regra).toContain("JOIN public.orcamento_aprovacoes a ON a.versao_id = v.id");
    expect(regra).toContain("public.orcamento_retrato_diferencas(v_versao.snapshot");
    expect(regra).toContain("Pedir nova aprovação ao cliente");
    expect(COD).not.toMatch(/\bCREATE TABLE\b|\bINSERT INTO\b|\bDELETE FROM\b|\bUPDATE public\./);
  });

  it("vale para toda porta que liga uma OS e não abre função ao navegador", () => {
    expect(COD).toContain("BEFORE UPDATE OF os_id ON public.orcamentos");
    expect(COD).toContain("WHEN (OLD.os_id IS NULL AND NEW.os_id IS NOT NULL)");
    for (const f of [
      "_orcamento_exigir_conteudo_aprovado(public.orcamentos)",
      "tg_orcamento_os_so_do_conteudo_aprovado()",
    ]) {
      expect(COD).toContain(`REVOKE ALL ON FUNCTION public.${f} FROM PUBLIC, anon, authenticated;`);
    }
    for (const f of [
      "_orcamento_exigir_conteudo_aprovado(",
      "tg_orcamento_os_so_do_conteudo_aprovado(",
    ]) {
      expect(cabecalhoDa(SQL, f)).toContain("SECURITY DEFINER");
      expect(cabecalhoDa(SQL, f)).toContain("SET search_path TO 'public'");
    }
  });
});

const temPostgres = existsSync("/usr/lib/postgresql/16/bin/initdb");

describe.skipIf(!temPostgres)("o ensaio num Postgres 16 descartável", () => {
  it("roda todos os cenários até o fim", { timeout: 90_000 }, () => {
    const saida = execFileSync("bash", ["-c", `bash ${PASTA}/rodar.sh 2>&1`], {
      cwd: RAIZ,
      encoding: "utf8",
    });
    for (const cenario of [
      "OK defeito reproduzido",
      "OK registros antigos",
      "OK conteúdo igual converte",
      "OK segunda conversão devolve a mesma OS",
      "OK item trocado: Os itens deste orçamento mudaram depois da aprovação",
      "OK quantidade",
      "OK medida",
      "OK nova aprovação pela equipe libera",
      "OK nova aprovação pelo link libera",
      "OK uma OS",
      "OK nenhuma OS do item trocado no meio",
      "OK md5 de antes",
      "== ENSAIO COMPLETO",
    ]) {
      expect(saida).toContain(cenario);
    }
  });
});
