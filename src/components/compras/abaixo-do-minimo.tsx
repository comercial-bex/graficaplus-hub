import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PackagePlus, PackageSearch } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { mensagemErro } from "@/lib/erros";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  pedidoParaRepor,
  porFornecedor,
  type MaterialParaRepor,
  type PedidoInicial,
} from "@/domain/estoque/repor";

export const CHAVE_DO_MINIMO = ["materiais", "abaixo-do-minimo"] as const;

export async function buscarAbaixoDoMinimo(): Promise<MaterialParaRepor[]> {
  const { data, error } = await (supabase.rpc as any)("materiais_abaixo_do_minimo");
  if (error) throw error;
  return ((data ?? []) as any[]).map((m) => ({
    ...m,
    estoque: Number(m.estoque),
    minimo: Number(m.minimo),
    em_pedido: Number(m.em_pedido),
    sugerido: Number(m.sugerido),
    ultimo_custo: m.ultimo_custo == null ? null : Number(m.ultimo_custo),
  }));
}

const n2 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** Material abaixo do mínimo, separado por fornecedor: um clique abre o pedido já preenchido. */
export function AbaixoDoMinimo({ onPedir }: { onPedir: (p: PedidoInicial) => void }) {
  const [aberto, setAberto] = useState(false);
  const { data, error } = useQuery({ queryKey: CHAVE_DO_MINIMO, queryFn: buscarAbaixoDoMinimo });
  if (error) {
    return (
      <p role="alert" className="mb-3 text-sm text-destructive">
        Não deu para ler o que está abaixo do mínimo: {mensagemErro(error)}
      </p>
    );
  }
  if (!data || data.length === 0) return null;
  const aPedir = data.filter((m) => m.sugerido > 0).length;

  return (
    <Card className="mb-3">
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <PackageSearch className="h-4 w-4 text-muted-foreground" />
            {data.length === 1
              ? "1 material abaixo do mínimo"
              : `${data.length} materiais abaixo do mínimo`}
            {aPedir < data.length && ` (${data.length - aPedir} já em pedido)`}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="h-11 md:h-8"
            aria-expanded={aberto}
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? "Esconder" : "Ver e pedir"}
          </Button>
        </div>
        {aberto &&
          porFornecedor(data).map((g) => {
            const pedido = pedidoParaRepor(g.materiais);
            return (
              <div key={g.fornecedor ?? ""} className="space-y-2 rounded-md border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {g.fornecedor ?? "Sem fornecedor definido"}
                  </span>
                  {pedido.itens.length > 0 && (
                    <Button size="sm" className="h-11 md:h-8" onClick={() => onPedir(pedido)}>
                      <PackagePlus className="mr-1 h-4 w-4" /> Abrir pedido ({pedido.itens.length})
                    </Button>
                  )}
                </div>
                <ul className="divide-y text-sm">
                  {g.materiais.map((m) => (
                    <li
                      key={m.material_id}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5"
                    >
                      <span>{m.material}</span>
                      <span className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                        <span>
                          tem {n2(m.estoque)} de {n2(m.minimo)} {m.unidade}
                        </span>
                        {m.em_pedido > 0 && (
                          <Badge variant="secondary" className="font-normal">
                            {n2(m.em_pedido)} em pedido
                          </Badge>
                        )}
                        {m.sugerido > 0 && <span>sugestão {n2(m.sugerido)}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
      </CardContent>
    </Card>
  );
}
