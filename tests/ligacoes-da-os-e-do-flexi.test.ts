import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { candidatosParaLigar, podeLigarAMao } from "../src/domain/financeiro/conciliar-a-mao";
import { consumoPorMaterial } from "../src/domain/os/materiais-da-os";
import { depoisDoEstorno, saidasParaEstornar } from "../src/domain/os/estorno-da-baixa";
import { etapasQueSeForcam } from "../src/domain/os/etapas";
import {
  avisoDoTempo,
  motivoEmPalavras,
  podeContarTempo,
  sugestaoComMedido,
  textoDoMedido,
  type SituacaoDoJob,
} from "../src/domain/flexi/efeitos";

/**
 * O que o mapa do sistema achou solto na OS e no Flexi (22/12/2026). O comportamento do banco está provado em
 * docs/ensaio-ligacoes-da-os-e-do-flexi; aqui ficam as contas da tela e o que não pode sair do texto da migração.
 */

const ler = (p: string) => readFileSync(p, "utf8");
const FLEXI = ler("supabase/migrations/20261222192000_flexi_material_e_tempo.sql");
const TELA_DA_OS = ler("src/routes/_authenticated/os.$id.tsx");

describe("estornar a baixa", () => {
  const mov = (id: string, tipo: string, origem: string | null, de: string | null = null) => ({
    id,
    tipo,
    origem,
    movimentacao_origem_id: de,
  });

  it("oferece só a saída da baixa da OS que ainda não voltou", () => {
    const movimentos = [
      mov("a", "saida", "baixa_os"),
      mov("b", "saida", "baixa_os"),
      mov("c", "saida", "perda"),
      mov("d", "entrada", "estorno_os", "a"),
    ];
    expect(saidasParaEstornar(movimentos).map((m) => m.id)).toEqual(["b"]);
  });

  it("o que voltou ao estoque sai do 'baixado' da OS", () => {
    const m = (tipo: string, origem: string) => ({ material_id: "m", quantidade: 2, tipo, origem });
    const consumo = consumoPorMaterial([m("saida", "baixa_os"), m("entrada", "estorno_os")], []);
    expect(consumo.get("m")?.consumido).toBe(0);
  });

  it("diz antes se vai dar para baixar de novo", () => {
    expect(depoisDoEstorno(true, false)).toContain("baixar de novo");
    expect(depoisDoEstorno(false, false)).toContain("estornar todos");
    expect(depoisDoEstorno(true, true)).toContain("não recebe uma nova baixa");
  });
});

describe("forçar a etapa", () => {
  it("não oferece a atual, concluir, faturar nem cancelar", () => {
    const opcoes = etapasQueSeForcam("em_corte").map((s) => s.status);
    for (const fora of ["em_corte", "concluido", "faturado", "cancelado", "producao"])
      expect(opcoes).not.toContain(fora);
    expect(opcoes).toContain("em_acabamento");
  });

  it("o botão existe no computador e no celular, os dois atrás de os.status.override", () => {
    expect(TELA_DA_OS).toContain('const podeForcarEtapa = hasPermission("os.status.override")');
    expect(TELA_DA_OS.match(/\{podeForcarEtapa && \(/g)).toHaveLength(3); // janela, botão e menu Mais
  });
});

describe("conciliar à mão", () => {
  const ligado = { origem: "extrato", pagamento_id: null, conta_pagar_id: null, os_id: null };

  it("só a linha solta ou a que a importação criou pode ser ligada", () => {
    expect(podeLigarAMao(null)).toBe(true);
    expect(podeLigarAMao(ligado)).toBe(true);
    expect(podeLigarAMao({ ...ligado, origem: "manual" })).toBe(false);
    expect(podeLigarAMao({ ...ligado, pagamento_id: "p" })).toBe(false);
  });

  it("tira o que tem dono ou é de outra conta e põe a data mais próxima primeiro", () => {
    const m = (id: string, data: string, conta_id: string | null = null) => ({
      id,
      data,
      descricao: id,
      valor: 80,
      conta_id,
      conta_pagar_id: id === "conta-ligada" ? "cp1" : null,
      pagamento_id: null,
    });
    const lista = [
      m("longe", "2026-12-01"),
      m("perto", "2026-12-11"),
      m("usado", "2026-12-10"),
      m("conta-ligada", "2026-12-10"),
      m("outra", "2026-12-10", "c2"),
    ];
    const r = candidatosParaLigar(lista, new Set(["usado", "cp1"]), {
      data: "2026-12-10",
      conta_id: "c1",
    });
    expect(r.map((x) => x.id)).toEqual(["perto", "longe"]);
  });
});

describe("Flexi: tempo e metragem", () => {
  const medido = {
    material_id: "m",
    medido: 1.6,
    previsto_dos_itens: 2,
    trabalhos: 1,
    completo: true,
  };

  it("a baixa sugere o medido, mais o previsto do que não passou pela plotter", () => {
    expect(sugestaoComMedido(3, medido)).toBe(2.6);
  });

  it("nunca passa do previsto, e fica no previsto enquanto faltam cópias ou medida", () => {
    expect(sugestaoComMedido(3, { ...medido, medido: 9 })).toBe(3);
    expect(sugestaoComMedido(3, { ...medido, completo: false })).toBe(3);
    expect(sugestaoComMedido(3, undefined)).toBe(3);
    expect(textoDoMedido({ ...medido, medido: 9 }, "m²")).toContain("inventário");
  });

  it("todo motivo que o banco devolve tem frase", () => {
    const motivos = [...FLEXI.matchAll(/(?:THEN|'motivo',) '([a-z_]+)'/g)].map((m) => m[1]);
    expect(new Set(motivos).size).toBeGreaterThanOrEqual(9);
    for (const m of motivos)
      expect(motivoEmPalavras(m), m).not.toBe("não foi possível contar agora");
    expect(avisoDoTempo(null)).toContain("não foi contado");
    expect(avisoDoTempo({ contado: true, minutos: 9, os_numero: 4 })).toBe(
      "9 min de máquina contados na OS nº 4.",
    );
  });

  it("'Contar tempo' só aparece quando o banco aceitaria", () => {
    const s: SituacaoDoJob = {
      rip_job_id: "j",
      os_id: "o",
      os_numero: 1,
      os_encerrada: false,
      estoque_baixado: false,
      minutos: null,
      motivo: null,
    };
    expect(podeContarTempo(s)).toBe(true);
    expect(podeContarTempo({ ...s, minutos: 9 })).toBe(false);
    expect(podeContarTempo({ ...s, motivo: "anterior" })).toBe(false);
    expect(podeContarTempo({ ...s, os_encerrada: true })).toBe(false);
    expect(podeContarTempo(undefined)).toBe(false);
  });

  it("a migração do Flexi não grava estoque: a baixa tem uma porta só", () => {
    expect(FLEXI).not.toMatch(
      /(INSERT INTO|UPDATE)\s+(public\.)?(movimentacoes_estoque|material_lotes|estoque_reservas)/i,
    );
  });
});
