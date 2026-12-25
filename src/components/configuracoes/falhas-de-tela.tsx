/* eslint-disable @typescript-eslint/no-explicit-any -- tabela nova ainda fora de types.ts */
import { useQuery } from "@tanstack/react-query";
import { Carregando } from "@/components/bex/Carregando";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { juntarFalhas, type FalhaDeTela } from "@/domain/sistema/falhas";
import { supabase } from "@/integrations/supabase/client";

const DIAS = 30;

/** As mensagens de erro que a equipe viu, juntas por tela, da mais repetida para a menos. Só o administrador lê. */
export function FalhasDeTela() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["falhas-de-tela"],
    queryFn: async () => {
      const desde = new Date(Date.now() - DIAS * 86_400_000).toISOString();
      const { data: linhas, error } = await (supabase as any)
        .from("falhas_de_tela")
        .select("usuario_id, tela, mensagem, detalhe, codigo, criado_em")
        .gte("criado_em", desde)
        .order("criado_em", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return juntarFalhas((linhas ?? []) as FalhaDeTela[]);
    },
  });
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Erros que a equipe viu nos últimos {DIAS} dias</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <Carregando />
        ) : isError ? (
          <p className="px-6 pb-6 text-sm text-destructive">Não foi possível ler os erros agora.</p>
        ) : !data || data.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-muted-foreground">
            Nenhum erro registrado no período.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tela</TableHead>
                <TableHead>O que apareceu</TableHead>
                <TableHead>Vezes</TableHead>
                <TableHead>Pessoas</TableHead>
                <TableHead>Última</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((f) => (
                <TableRow key={f.chave}>
                  <TableCell className="font-mono text-xs">{f.tela}</TableCell>
                  <TableCell className="text-sm">
                    {f.mensagem}
                    {f.detalhe && (
                      <div className="break-all text-xs text-muted-foreground">{f.detalhe}</div>
                    )}
                  </TableCell>
                  <TableCell>{f.vezes}</TableCell>
                  <TableCell>{f.pessoas}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {new Date(f.ultima).toLocaleString("pt-BR")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
