import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { DicaIcone } from "@/components/bex/Dica";

type Tone = "cyan" | "magenta" | "lime" | "amber" | "muted";

const accent: Record<Tone, { border: string; text: string; glow: string }> = {
  cyan: {
    border: "border-l-[color:var(--bex-cyan)]",
    text: "text-[color:var(--status-cyan)]",
    glow: "bg-[color:var(--bex-cyan)]/5",
  },
  magenta: {
    border: "border-l-[color:var(--bex-magenta)]",
    text: "text-[color:var(--status-magenta)]",
    glow: "bg-[color:var(--bex-magenta)]/5",
  },
  lime: {
    border: "border-l-[color:var(--bex-amber)]",
    text: "text-[color:var(--status-amber)]",
    glow: "bg-[color:var(--bex-amber)]/5",
  },
  amber: {
    border: "border-l-[color:var(--bex-amber)]",
    text: "text-[color:var(--status-amber)]",
    glow: "bg-[color:var(--bex-amber)]/5",
  },
  muted: {
    border: "border-l-border",
    text: "text-muted-foreground",
    glow: "bg-foreground/5",
  },
};

/** Cartão de indicador: borda esquerda no acento, brilho circular e número em destaque. */
export function KpiCard({
  label,
  value,
  delta,
  hint,
  icon: Icon,
  tone = "cyan",
  className,
}: {
  label: string;
  value: string | number;
  delta?: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: Tone;
  className?: string;
}) {
  const a = accent[tone] ?? accent.cyan;

  return (
    <div
      data-tom={tone}
      className={cn(
        "indicador @container relative overflow-hidden rounded-lg border border-border border-l-4 bg-card p-4 shadow-sm transition-shadow hover:shadow-md",
        a.border,
        className,
      )}
    >
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-1.5">
            <p className="line-clamp-2 min-w-0 break-words text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
            <span className="contents [.tela-vidro_&]:hidden">
              <DicaIcone texto={hint} rotulo={label} />
            </span>
          </div>
          {/* Cartão estreito: o rótulo vale mais que o ícone. */}
          {Icon && <Icon className={cn("hidden h-4 w-4 shrink-0 @[13rem]:block", a.text)} />}
        </div>
        {/* A letra acompanha a largura do cartão: em 4 colunas, "R$ 25.224,54" saía cortado na borda. */}
        <h3
          className={cn(
            "mt-1 font-extrabold tabular-nums text-foreground",
            typeof value === "string" && value.includes("R$")
              ? cn(
                  "whitespace-nowrap text-lg tracking-tight @[12rem]:text-2xl @[15rem]:text-3xl",
                  value.length <= 12 && "@[9.5rem]:text-xl",
                )
              : "break-words text-3xl",
          )}
        >
          {value}
        </h3>
        {/* No vidro o apoio fica escrito embaixo do número, sem precisar tocar no "?". */}
        {hint && <p className="mt-1 hidden text-sm leading-snug text-muted-foreground [.tela-vidro_&]:block">{hint}</p>}
        {delta && (
          <div className="mt-2 flex items-center gap-2">
            <span className={cn("text-xs font-bold uppercase tracking-wide", a.text)}>
              {delta}
            </span>
          </div>
        )}
      </div>
      <div className={cn("indicador-brilho absolute -mt-10 -mr-10 top-0 right-0 h-24 w-24 rounded-full", a.glow)} />
    </div>
  );
}
