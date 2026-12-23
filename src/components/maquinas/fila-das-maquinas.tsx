import { useQuery } from "@tanstack/react-query";
import { comFila, maquinasQueNaoAlcancam, textoDaFila, type FilaDaMaquina } from "@/domain/maquinas/fila";
import { isoLocal } from "@/domain/orcamentos/acordo";
import { supabase } from "@/integrations/supabase/client";

/** O que já está na fila de cada máquina, ao lado da data que se promete ao cliente. É ajuda: se não carregar, some. */
export function FilaDasMaquinas({ prazo }: { prazo: string | null }) {
  const { data } = useQuery({
    queryKey: ["fila-das-maquinas"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("fila_das_maquinas");
      if (error) throw error;
      return (data ?? []) as FilaDaMaquina[];
    },
  });
  if (!data) return null;
  const filas = comFila(data);
  const apertadas = maquinasQueNaoAlcancam(data, prazo);
  return (
    <div className="space-y-1 rounded-md border p-3 text-sm" data-testid="fila-das-maquinas">
      <p className="font-medium">Fila das máquinas</p>
      {filas.length === 0 ? (
        <p className="text-muted-foreground">Nenhum trabalho esperando na agenda das máquinas.</p>
      ) : (
        <ul className="space-y-0.5 text-muted-foreground">
          {filas.map((f) => (
            <li key={f.maquina_id}>{textoDaFila(f, isoLocal(new Date()))}</li>
          ))}
        </ul>
      )}
      {apertadas.length > 0 && (
        <p role="alert" className="font-medium text-destructive">
          A data escolhida vem antes de {apertadas.map((f) => f.maquina).join(" e ")} ficar livre.
        </p>
      )}
      <p className="text-xs text-muted-foreground">Conta só o que está na agenda das máquinas. OS sem agendamento não entra.</p>
    </div>
  );
}
