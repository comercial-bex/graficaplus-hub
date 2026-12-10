import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FAMILIAS_DE_MATERIAL, variantesDoMaterial } from "@/domain/orcamentos/material-do-produto";

/**
 * O adesivo impresso é UM produto com dois preços (balcão e tabela do parceiro, o "Adesivo TOP" do WhatsApp). Em 10/12/2026 o dono confirmou
 * e o produto "Adesivo vinil branco impresso" passou a se chamar "Adesivo impresso". A tela do "Material do adesivo" casa o produto pelo NOME,
 * então ela tem de funcionar com o nome antigo (antes da migração) e com o novo (depois).
 */

const NOVO = "Adesivo impresso";
const ANTIGO = "Adesivo vinil branco impresso";
// Os produtos ATIVOS do catálogo vivo em 10/12/2026 que são variações do adesivo (os outros três da família estão inativos).
const TRANSPARENTE = { nome: "Adesivo transparente" };

describe("o cartão Branco TOP do Material do adesivo", () => {
  it("aparece com o nome novo", () => {
    const v = variantesDoMaterial(NOVO, [{ nome: NOVO }, TRANSPARENTE]);
    expect(v?.titulo).toBe("Material do adesivo");
    expect(v?.opcoes.map((o) => o.rotulo)).toEqual(["Branco TOP", "Transparente"]);
    expect(v?.opcoes.find((o) => o.atual)?.rotulo).toBe("Branco TOP");
  });

  it("continua aparecendo com o nome antigo (a tela publicada antes da migração, ou uma cópia antiga do catálogo)", () => {
    const v = variantesDoMaterial(ANTIGO, [{ nome: ANTIGO }, TRANSPARENTE]);
    expect(v?.opcoes.map((o) => o.rotulo)).toEqual(["Branco TOP", "Transparente"]);
    expect(v?.opcoes.find((o) => o.atual)?.rotulo).toBe("Branco TOP");
  });

  it("estando em outra variação, o produto Branco TOP aparece nos dois casos, com qualquer um dos nomes", () => {
    for (const nome of [NOVO, ANTIGO]) {
      const v = variantesDoMaterial("Adesivo transparente", [{ nome }, TRANSPARENTE]);
      expect(v?.opcoes.map((o) => o.rotulo), nome).toEqual(["Branco TOP", "Transparente"]);
      expect(v?.opcoes.find((o) => o.atual)?.rotulo, nome).toBe("Transparente");
    }
  });

  it("o nome não diferencia maiúscula nem espaço nas pontas, nem no nome antigo", () => {
    expect(variantesDoMaterial("  adesivo IMPRESSO ", [{ nome: "ADESIVO VINIL BRANCO IMPRESSO " }, TRANSPARENTE])?.opcoes).toHaveLength(2);
  });

  it("nenhum nome, novo ou antigo, se repete entre as variações das famílias", () => {
    const nomes = FAMILIAS_DE_MATERIAL.flatMap((f) => f.variantes.flatMap((v) => [v.nome, ...(v.tambemChamado ?? [])].map((n) => n.trim().toLowerCase())));
    expect(new Set(nomes).size).toBe(nomes.length);
  });
});

describe("a migração que renomeia o produto", () => {
  const MIGRACAO = readFileSync("supabase/migrations/20261210100000_adesivo_impresso_nome_do_produto.sql", "utf8");
  const CODIGO = MIGRACAO.replace(/^\s*--.*$/gm, "");

  it("mexe só em UM produto (pelo id) e só no nome e na nota; preço, custo e margem ficam de fora do SET", () => {
    const sets = [...CODIGO.matchAll(/UPDATE public\.(\w+)[\s\S]*?WHERE/g)].map((m) => m[1]);
    expect(sets).toEqual(["produtos", "produto_ficha"]);
    const setDoProduto = CODIGO.slice(CODIGO.indexOf("UPDATE public.produtos"), CODIGO.indexOf("UPDATE public.produto_ficha"));
    expect(setDoProduto).toMatch(/SET nome = 'Adesivo impresso'/);
    expect(setDoProduto).not.toMatch(/preco_|custo_|margem_|ativo\s*=/);
    expect((CODIGO.match(/aef1d1c9-5dbb-4860-bb80-818d64729464/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it("confere dentro dela que preço, custo, margem e situação não mudaram, e que há um só produto com o nome novo", () => {
    for (const campo of ["preco_base", "preco_parceiro", "preco_parceiro_acima", "acima_de_m2", "custo_medio", "margem_minima", "ativo"]) {
      expect(CODIGO).toContain(`v_depois.${campo} IS DISTINCT FROM v_antes.${campo}`);
    }
    expect(CODIGO).toMatch(/count\(\*\) FROM public\.produtos WHERE lower\(btrim\(nome\)\) = 'adesivo impresso'\) <> 1/);
  });

  it("não reescreve o histórico: nenhum UPDATE em itens de orçamento, de OS, versões nem mensagens", () => {
    expect(CODIGO).not.toMatch(/UPDATE\s+public\.(orcamento_itens|itens_os|orcamento_versoes|orcamento_versao_itens|whatsapp_mensagens|notificacoes_fila|logs_auditoria)/);
    expect(CODIGO).not.toMatch(/DELETE FROM/);
  });

  it("acrescenta os apelidos que a equipe usa, sem tirar nenhum", () => {
    for (const a of ["adesivo top", "adesivo vinil branco", "vinil branco impresso", "adesivo vinil branco impresso"]) expect(CODIGO).toContain(`'${a}'`);
    expect(CODIGO).toMatch(/SET apelidos = coalesce\(f\.apelidos, '\{\}'\) \|\|/);
  });

  it("recusa renomear se o produto já mudou de nome ou se já existe outro com o nome novo, e traz o bloco DESFAZER", () => {
    expect(CODIGO).toMatch(/v_nome NOT IN \('Adesivo vinil branco impresso', 'Adesivo impresso'\)/);
    expect(CODIGO).toMatch(/Já existe outro produto chamado/);
    expect(MIGRACAO).toMatch(/DESFAZER/);
  });
});

describe("os nomes que o código usa para este produto", () => {
  it("a tabela de terceirizados e o assistente de novo produto usam o nome novo", () => {
    expect(readFileSync("src/domain/simulacao/tabela-terceirizados.ts", "utf8")).not.toContain(ANTIGO);
    expect(readFileSync("src/domain/catalogo/novo-produto-em-passos.ts", "utf8")).not.toContain(ANTIGO);
  });
});
