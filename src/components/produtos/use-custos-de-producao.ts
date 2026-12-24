/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lerCustosDeProducao } from "@/domain/catalogo/margem-do-cadastro";

/** Custo de produção de todos os produtos. Só quem vê o financeiro pergunta; o banco recusa os outros. */
export function useCustosDeProducao(habilitado: boolean) {
  return useQuery({
    queryKey: ["produtos", "custos-de-producao"],
    enabled: habilitado,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("custos_de_producao_dos_produtos");
      if (error) throw error;
      return lerCustosDeProducao(data);
    },
  });
}
