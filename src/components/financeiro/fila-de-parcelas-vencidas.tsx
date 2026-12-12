import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  fraseDoAtraso,
  parcelasVencidas,
  type ParcelaDaFila,
} from "@/domain/financeiro/parcelas-vencidas";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
// Meio-dia fixo: data sem hora lida como UTC volta um dia no fuso de Macapá.
const dia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR");
const DE_INICIO = 8;

type ContaDaFila<P> = {
  cliente: string | null;
  os_id: string | null;
  os_numero: number | string | null;
  parcelas: readonly P[];
};

/**
 * A fila de cobrança no alto de Contas a receber, sem depender dos filtros da lista. Não envia nada:
 * mensagem de cobrança ao cliente só sai com o OK de uma pessoa, fora desta fila.
 */
export function FilaDeParcelasVencidas<
  P extends ParcelaDaFila & { parcela_id: string },
  C extends ContaDaFila<P>,
>({
  contas,
  hoje,
  podeDarBaixa,
  onBaixa,
}: {
  contas: readonly C[];
  hoje: string;
  podeDarBaixa: boolean;
  onBaixa: (conta: C, parcela: P) => void;
}) {
  const [todas, setTodas] = useState(false);
  const fila = parcelasVencidas<P, C>(contas, hoje);
  if (fila.length === 0) return null;
  const total = fila.reduce((s, l) => s + Math.round(l.parcela.valor * 100), 0) / 100;
  return (
    <Card
      className="border-l-4 border-l-[color:var(--bex-magenta)]"
      data-testid="fila-parcelas-vencidas"
    >
      <CardContent className="space-y-3 p-4 md:p-5">
        <h2 className="text-lg font-bold text-foreground">
          Parcelas vencidas: {fila.length} · {brl(total)}
        </h2>
        <ul className="divide-y divide-border">
          {(todas ? fila : fila.slice(0, DE_INICIO)).map(({ conta, parcela, dias }) => (
            <li
              key={parcela.parcela_id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
            >
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-base font-semibold text-foreground">
                  {conta.cliente ?? "Cliente sem nome"}
                  {conta.os_numero != null ? ` · OS #${conta.os_numero}` : ""}
                </p>
                <p className="text-base text-muted-foreground">
                  <strong className="text-destructive">{fraseDoAtraso(dias)}</strong> · venceu em{" "}
                  {dia(parcela.vencimento as string)}
                </p>
              </div>
              <span className="text-base font-bold tabular-nums text-foreground">
                {brl(parcela.valor)}
              </span>
              {conta.os_id && (
                <Button asChild variant="outline" className="min-h-11 text-base">
                  <Link to="/os/$id" params={{ id: conta.os_id }}>
                    Abrir a OS <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              )}
              {podeDarBaixa && (
                <Button className="min-h-11 text-base" onClick={() => onBaixa(conta, parcela)}>
                  <ArrowDownToLine className="mr-1 h-4 w-4" /> Dar baixa
                </Button>
              )}
            </li>
          ))}
        </ul>
        {fila.length > DE_INICIO && (
          <Button
            variant="outline"
            className="min-h-11 text-base"
            aria-expanded={todas}
            onClick={() => setTodas((v) => !v)}
          >
            {todas ? "Mostrar menos" : `Mostrar as ${fila.length} parcelas vencidas`}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
