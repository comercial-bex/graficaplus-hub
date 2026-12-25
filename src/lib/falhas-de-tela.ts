/* eslint-disable @typescript-eslint/no-explicit-any -- tabela nova ainda fora de types.ts */
import { supabase } from "@/integrations/supabase/client";
import { aoMostrarErro, type ErroMostrado } from "@/lib/erros";

/**
 * Rastro das falhas (25/12/2026): a mensagem de erro que a pessoa viu, em que tela e com que código.
 *
 * Antes o erro só ia para o console de quem estava usando e a gerência só sabia quando alguém reclamava no grupo.
 * Não guarda o que foi digitado: valores, telefones, documentos e e-mails saem mascarados. Falha em silêncio.
 */

const REPETICAO_MS = 10 * 60_000;
const vistas = new Map<string, number>();

export function mascarar(texto: string): string {
  return texto
    .replace(/=\([^)]*\)/g, "=(…)")
    .replace(/: "[^"]*"/g, ': "…"')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "…@…")
    .replace(/\d(?:[\d.\-/() ]{3,}\d)/g, "…")
    .slice(0, 300);
}

/** `/os/3f2a…` vira `/os/:id`; código de link público nunca vai para o registro. */
export function telaSemIdentificador(caminho: string): string {
  const partes = caminho.split("/").map((p) => (p.length >= 20 || /^\d+$/.test(p) ? ":id" : p));
  return partes.join("/").slice(0, 120) || "/";
}

/** A mesma falha na mesma tela conta uma vez a cada 10 minutos: a tela redesenha e repete a frase. */
export function deveRegistrar(chave: string, agora: number): boolean {
  const antes = vistas.get(chave);
  if (antes !== undefined && agora - antes < REPETICAO_MS) return false;
  if (vistas.size > 200) vistas.clear();
  vistas.set(chave, agora);
  return true;
}

export function registrarFalha({ mensagem, bruto, codigo }: ErroMostrado): void {
  if (typeof window === "undefined") return;
  try {
    const tela = telaSemIdentificador(window.location.pathname);
    const linha = {
      tela,
      mensagem: mascarar(mensagem) || "Erro sem mensagem",
      detalhe: bruto && bruto !== mensagem ? mascarar(bruto) : null,
      codigo: codigo ? codigo.slice(0, 20) : null,
    };
    if (!deveRegistrar(`${tela}|${linha.mensagem}|${linha.detalhe ?? ""}`, Date.now())) return;
    // Sem sessão não há a quem atribuir, e o banco recusaria: página pública não registra.
    void supabase.auth
      .getSession()
      .then(({ data }) =>
        data.session ? (supabase as any).from("falhas_de_tela").insert(linha) : null,
      )
      .then(
        () => undefined,
        () => undefined,
      );
  } catch {
    /* registrar a falha nunca vira outra falha */
  }
}

export function ligarRastroDeFalhas(): void {
  aoMostrarErro(registrarFalha);
}
