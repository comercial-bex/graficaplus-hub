import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { mensagemErro } from "@/lib/erros";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

type Sugestao = { lead_id: string; cliente_id: string; cliente_nome: string; motivo: string };

const MOTIVO: Record<string, string> = {
  orcamento_aprovado: "orçamento aprovado: passa para Ganho",
  mesmo_telefone: "mesmo telefone: continua no estágio de hoje",
};

/**
 * Contatos que já têm cadastro de cliente (23/12/2026). O banco só sugere quando aponta para UM cliente, e confere o
 * par de novo na hora de ligar. Some quando não há nada a ligar.
 */
export function JaSaoClientes({ leads }: { leads: { id: string; nome: string }[] }) {
  const qc = useQueryClient();
  const [fora, setFora] = useState<Set<string>>(new Set());
  const { data: sugestoes = [], error } = useQuery({
    queryKey: ["leads", "ja-sao-clientes"],
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("leads_que_ja_sao_clientes");
      if (error) throw error;
      return (data ?? []) as Sugestao[];
    },
  });
  const nomeDo = new Map(leads.map((l) => [l.id, l.nome]));
  const escolhidas = sugestoes.filter((s) => !fora.has(s.lead_id));

  const ligar = useMutation({
    mutationFn: async () => {
      let feitas = 0;
      const falhas: string[] = [];
      for (const s of escolhidas) {
        const { error } = await (supabase.rpc as any)("ligar_lead_ao_cliente", {
          p_lead_id: s.lead_id,
          p_cliente_id: s.cliente_id,
        });
        if (error) falhas.push(`${nomeDo.get(s.lead_id) ?? "Contato"}: ${mensagemErro(error)}`);
        else feitas += 1;
      }
      return { feitas, falhas };
    },
    onSuccess: ({ feitas, falhas }) => {
      if (feitas > 0) toast.success(`${feitas} ${feitas === 1 ? "contato ligado" : "contatos ligados"} ao cadastro.`);
      if (falhas.length > 0) toast.error("Nem todos foram ligados", { description: falhas.join("\n") });
      for (const chave of ["leads", "clientes", "funil"]) void qc.invalidateQueries({ queryKey: [chave] });
    },
  });

  if (error) return <p role="alert" className="text-sm text-destructive">Não consegui procurar contatos que já são clientes: {mensagemErro(error)}</p>;
  if (sugestoes.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Já são clientes ({sugestoes.length})</CardTitle>
        <p className="text-sm text-muted-foreground">
          Estes contatos têm cadastro. Desmarque o que não for a mesma pessoa e ligue os outros. Nenhuma mensagem é enviada.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-md border border-border">
          {sugestoes.map((s) => (
            <li key={s.lead_id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                <Checkbox
                  checked={!fora.has(s.lead_id)}
                  onCheckedChange={(c) =>
                    setFora((f) => {
                      const n = new Set(f);
                      if (c === true) n.delete(s.lead_id);
                      else n.add(s.lead_id);
                      return n;
                    })
                  }
                />
                <span className="min-w-0 flex-1 break-words">
                  <span className="font-medium">{nomeDo.get(s.lead_id) ?? "Contato"}</span> é o cliente{" "}
                  <span className="font-medium">{s.cliente_nome}</span>
                  <span className="block text-xs text-muted-foreground">{MOTIVO[s.motivo] ?? s.motivo}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <Button disabled={escolhidas.length === 0 || ligar.isPending} onClick={() => ligar.mutate()}>
          {ligar.isPending ? "Ligando…" : `Ligar ${escolhidas.length} ao cadastro`}
        </Button>
      </CardContent>
    </Card>
  );
}
