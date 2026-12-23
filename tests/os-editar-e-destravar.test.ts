import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parteDaOs, saidaDaTrava } from "../src/domain/os/acao-da-trava";
import { ROTULO_BLOQUEIO } from "../src/domain/os/etapas";

const ler = (c: string) => readFileSync(c, "utf8");
const TELA = ler("src/routes/_authenticated/os.$id.tsx");
const QUADRO = ler("src/routes/_authenticated/kanban.tsx");
const TRAVA = ler("src/components/os/trava-com-acao.tsx");
const SQL = ler("supabase/migrations/20261223240000_editar_os.sql");

const TUDO = { verFinanceiro: true, editar: true, trocarResponsavel: true, atender: true };
const NADA = { verFinanceiro: false, editar: false, trocarResponsavel: false, atender: false };

/** As que não travam mais (fechamento assistido) ou têm botão próprio no componente. */
const SEM_SAIDA_PROPRIA = [
  "atendimento_nao_validado",
  "arte_nao_aprovada",
  "qualidade_aprovada",
  "materiais_baixados",
  "custos_operacionais",
  "sem_layout",
  "sem_medidas",
  // O próprio texto diz: escolha retirada ou entrega, que estão logo abaixo no diálogo.
  "peca_nao_saiu",
];

describe("toda trava tem saída", () => {
  it.each(Object.keys(ROTULO_BLOQUEIO).filter((c) => !SEM_SAIDA_PROPRIA.includes(c)))("%s", (codigo) => {
    expect(saidaDaTrava(codigo, TUDO)).not.toBeNull();
    expect(saidaDaTrava(codigo, NADA)).not.toBeNull();
  });
  it("quem não vê o financeiro nem troca o responsável lê a quem pedir, sem botão", () => {
    for (const c of ["sem_pagamento", "pagamentos_pendentes", "sem_custo_previsto", "sem_responsavel", "margem_baixa"]) {
      expect(saidaDaTrava(c, NADA)?.tipo).toBe("pedir");
      expect(saidaDaTrava(c, TUDO)?.tipo).toBe("parte");
    }
  });
  it("a arte e o atendimento têm o botão no componente", () => {
    expect(TRAVA).toContain("<AceiteDaArteRapido");
    expect(TRAVA).toContain("<ValidarAtendimento");
  });
  it("cada parte que não é aba existe na tela com o id que o link procura", () => {
    for (const parte of ["tarefas", "producao", "qualidade", "abas"]) expect(TELA).toContain(`id="os-${parte}"`);
    for (const aba of ["itens", "arquivos", "financeiro"]) expect(TELA).toContain(`<TabsContent value="${aba}"`);
    expect(parteDaOs("financeiro")).toBe("financeiro");
    expect(parteDaOs("qualquer")).toBeUndefined();
  });
});

describe("resolver na aba atualiza o painel do que falta", () => {
  it("todo gesto que refaz os arquivos ou os pagamentos da OS refaz as travas", () => {
    const refaz = TELA.match(/queryKey: \["(?:arquivos-os|pag-os)", osId\] \}\);/g) ?? [];
    const comTravas =
      TELA.match(/queryKey: \["(?:arquivos-os|pag-os)", osId\] \}\);\s*void qc\.invalidateQueries\(\{ queryKey: \["kanban-bloqueios"\]/g) ?? [];
    expect(refaz.length).toBeGreaterThan(3);
    expect(comTravas.length).toBe(refaz.length);
  });
});

describe("concluir e cancelar não saem num toque só", () => {
  it("na tela da OS, a lista de etapas abre o diálogo de cada um", () => {
    expect(TELA).toMatch(/novoStatus === "concluido"\) \{\s*setFinalizar\("concluir"\);\s*return;/);
    expect(TELA).toMatch(/novoStatus === "cancelado" && !motivoDoCancelamento\) \{\s*setCancelarOpen\(true\);\s*return;/);
  });
  it("na ficha do Quadro também", () => {
    expect(QUADRO).toMatch(/novo === "concluido"\) \{\s*setConcluindo\(/);
    expect(QUADRO).toContain("<CancelarOsDialog");
  });
});

describe("editar_os", () => {
  it("confere quem chama, recusa OS encerrada e guarda o antes e o depois", () => {
    expect(SQL).toContain("require_permission('os.update')");
    expect(SQL).toContain("require_permission('kanban.move')");
    expect(SQL).toContain("require_permission('os.assign')");
    expect(SQL).toContain("os_esta_encerrada(v_os.status)");
    expect(SQL).toContain("'os_editada'");
    expect(SQL).toContain("FROM PUBLIC, anon");
  });
  it("não mexe em status: mudar status avisa o cliente", () => {
    const update = SQL.slice(SQL.indexOf("UPDATE public.ordens_servico"), SQL.indexOf("INSERT INTO public.logs_auditoria"));
    expect(update).not.toMatch(/\bstatus\b/);
  });
});
