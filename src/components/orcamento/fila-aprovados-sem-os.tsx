import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { fraseDeEspera, type LinhaSemOs } from "@/domain/orcamentos/fila-sem-os";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** A fila no alto de Orçamentos: cada linha com o botão que leva ao orçamento. Some quando está vazia. */
export function FilaAprovadosSemOs({
  linhas,
  mostrarValores,
  falhou,
}: {
  linhas: readonly LinhaSemOs[];
  mostrarValores: boolean;
  falhou: boolean;
}) {
  // Falha não vira fila vazia: "nada esperando" seria mentira.
  if (falhou) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-destructive/40 bg-card px-5 py-4 text-base text-destructive"
      >
        Não consegui ver agora quais orçamentos aprovados esperam a OS. Recarregue a tela.
      </p>
    );
  }
  if (linhas.length === 0) return null;
  const total = linhas.reduce((s, o) => s + Number(o.valor_total ?? 0), 0);
  return (
    <Card
      className="border-l-4 border-l-[color:var(--bex-magenta)]"
      data-testid="fila-aprovados-sem-os"
    >
      <CardContent className="space-y-3 p-4 md:p-5">
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Aprovados esperando OS: {linhas.length}
            {mostrarValores ? ` · ${moeda(total)}` : ""}
          </h2>
          <p className="text-base text-muted-foreground">
            O cliente aprovou e a produção ainda não foi avisada. Abra o orçamento e use "Converter
            em OS".
          </p>
        </div>
        <ul className="divide-y divide-border">
          {linhas.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-base font-semibold text-foreground">
                  #{o.numero} · {o.cliente_nome ?? o.contato_nome ?? "sem cliente"}
                </p>
                <p className="text-base text-muted-foreground">
                  {o.titulo ? `${o.titulo} · ` : ""}
                  {fraseDeEspera(o.dias)}
                </p>
              </div>
              {mostrarValores && (
                <span className="text-base font-bold tabular-nums text-foreground">
                  {moeda(Number(o.valor_total ?? 0))}
                </span>
              )}
              <Button asChild className="min-h-11 text-base">
                <Link to="/orcamentos/$id" params={{ id: o.id }}>
                  Abrir orçamento <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
