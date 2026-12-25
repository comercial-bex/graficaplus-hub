import { useQuery } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  pixDaEmpresa,
  textoDosDadosDaGrafica,
  type PixDaEmpresa,
} from "@/domain/pagamento/pix-da-empresa";
import { supabase } from "@/integrations/supabase/client";

async function copiar(texto: string, aviso: string) {
  try {
    await navigator.clipboard.writeText(texto);
    toast.success(aviso);
  } catch {
    toast.error("Não consegui copiar. Selecione o texto e copie à mão.");
  }
}

/** No link do cliente: para onde pagar, com o nome que tem de aparecer no banco. */
export function DadosParaPagar({ pix }: { pix: PixDaEmpresa }) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 text-sm">
          <div className="font-medium">Pagamento por Pix</div>
          <div className="break-all">
            {pix.rotulo}: <span className="font-mono">{pix.chave}</span>
          </div>
          <div className="text-muted-foreground">Favorecido: {pix.favorecido}</div>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => void copiar(pix.chave, "Chave Pix copiada")}
        >
          <Copy className="mr-1 h-4 w-4" /> Copiar chave
        </Button>
      </CardContent>
    </Card>
  );
}

/**
 * Dentro do orçamento, com qualquer forma de pagamento: antes a chave só aparecia depois de escolher Pix, e a
 * equipe só achava a opção de mandar direto ao cliente.
 */
export function CopiarDadosDaGrafica() {
  const empresa = useQuery({
    queryKey: ["empresa-config"],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- colunas do Pix fora dos tipos gerados
      const { data, error } = await (supabase as any)
        .from("empresa_config")
        .select("*")
        .eq("id", true)
        .maybeSingle();
      if (error) throw error;
      return data as Record<string, unknown> | null;
    },
    staleTime: 5 * 60_000,
  });
  const pix = pixDaEmpresa(empresa.data);
  if (!pix) return null;
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={() => void copiar(textoDosDadosDaGrafica(pix), "Dados para pagamento copiados")}
    >
      <Copy className="mr-1.5 h-4 w-4" /> Copiar os dados da gráfica (Pix)
    </Button>
  );
}
