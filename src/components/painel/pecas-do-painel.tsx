import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * As peças do Painel, das OS e do Quadro no vidro fumê (29/12/2026): número grande com o
 * apoio escrito embaixo, cartão de cor cheia e tabela com posição. As cores saem dos
 * tokens de `.tela-vidro` em src/styles.css.
 */

/** Rótulo, número grande e uma linha de apoio. */
export function Numero({ rotulo, valor, apoio, grande = false }: { rotulo: string; valor: ReactNode; apoio?: ReactNode; grande?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted-foreground">{rotulo}</p>
      <p className={cn("whitespace-nowrap font-bold tabular-nums tracking-tight text-foreground", grande ? "text-xl sm:text-2xl xl:text-3xl" : "text-xl xl:text-2xl")}>
        {valor}
      </p>
      {apoio && <p className="text-sm leading-snug text-muted-foreground">{apoio}</p>}
    </div>
  );
}

/** Uma linha de "nome … valor", como num extrato. */
export function Linha({ nome, valor, cor }: { nome: ReactNode; valor: ReactNode; cor?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border py-2.5 text-sm first:border-t-0">
      <span className="flex min-w-0 items-center gap-2">
        {cor && <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-sm" style={{ background: cor }} />}
        {nome}
      </span>
      <span className="whitespace-nowrap font-bold tabular-nums">{valor}</span>
    </div>
  );
}

const MEDALHA = [
  "border-[color:var(--ouro)] bg-[color:var(--ouro)]/25",
  "border-[color:var(--prata)] bg-[color:var(--prata)]/25",
  "border-[color:var(--bronze)] bg-[color:var(--bronze)]/25",
];

/** Tabela com posição (1º, 2º, 3º), quantidade e o valor em selo. */
export function Ranking({
  coluna,
  colunaQtd,
  colunaValor,
  linhas,
  vazio,
}: {
  coluna: string;
  colunaQtd?: string;
  colunaValor: string;
  linhas: { nome: string; qtd?: string; valor: string }[];
  vazio: string;
}) {
  if (linhas.length === 0) return <p className="text-sm text-muted-foreground">{vazio}</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-right text-muted-foreground">
          <th className="py-2 text-left font-semibold">{coluna}</th>
          {colunaQtd && <th className="hidden px-2 py-2 font-semibold sm:table-cell">{colunaQtd}</th>}
          <th className="py-2 font-semibold">{colunaValor}</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((l, i) => (
          <tr key={l.nome} className="border-t border-border text-right">
            <td className="py-2 text-left">
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full border text-xs font-bold tabular-nums",
                    MEDALHA[i] ?? "border-[color:var(--bex-cyan)]/50 bg-[color:var(--bex-cyan)]/15",
                  )}
                >
                  {i + 1}º
                </span>
                <span className="break-words font-semibold leading-tight">{l.nome}</span>
              </span>
            </td>
            {colunaQtd && <td className="hidden whitespace-nowrap px-2 py-2 tabular-nums sm:table-cell">{l.qtd}</td>}
            <td className="py-2">
              <span className="inline-block whitespace-nowrap rounded-lg border border-[color:var(--selo-valor-borda)] bg-[color:var(--selo-valor)] px-2.5 py-1 font-semibold tabular-nums">
                {l.valor}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
