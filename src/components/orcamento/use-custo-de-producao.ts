/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lerCustoDeProducao } from "@/domain/orcamentos/margem-de-producao";

/** Custo de produção do produto, para a margem do item. Só quem vê o financeiro pergunta; o banco recusa os outros. */
export function useCustoDeProducao(produtoId: string | null | undefined, habilitado: boolean) {
  return useQuery({
    queryKey: ["custo-de-producao", produtoId],
    enabled: habilitado && !!produtoId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("custo_de_producao_do_produto", {
        p_produto_id: produtoId,
      });
      if (error) throw error;
      return lerCustoDeProducao(data);
    },
  });
}
