/* eslint-disable @typescript-eslint/no-explicit-any -- tabelas e função fora dos tipos gerados */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { ConfirmarAcao } from "@/components/bex/ConfirmarAcao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";

type Estado = "desligada" | "teste" | "ligada";
const ROTULO: Record<Estado, string> = {
  desligada: "Desligado",
  teste: "Só números de teste",
  ligada: "Ligado para clientes",
};

/** A chave do autoatendimento no WhatsApp e os orçamentos dele que esperam aprovação. */
export function ChaveDoAutoatendimento() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();
  const [digitados, setDigitados] = useState<string | null>(null);
  const config = useQuery({
    queryKey: ["autoatendimento", "config"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("autoatendimento_config")
        .select("estado, numeros_teste")
        .maybeSingle();
      if (error) throw error;
      return data as { estado: Estado; numeros_teste: string[] } | null;
    },
  });
  const esperando = useQuery({
    queryKey: ["autoatendimento", "esperando"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("orcamentos")
        .select("id, numero, contato_nome")
        .eq("exige_aprovacao_interna", true)
        .is("aprovacao_interna_em", null)
        .eq("status", "rascunho")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as { id: string; numero: number; contato_nome: string | null }[];
    },
  });
  const numeros = digitados ?? (config.data?.numeros_teste ?? []).join(", ");
  const salvar = useMutation({
    mutationFn: async (estado: Estado) => {
      const { error } = await (supabase.rpc as any)("autoatendimento_config_salvar", {
        p_estado: estado,
        p_numeros: numeros
          .split(/[,;\n]/)
          .map((n) => n.trim())
          .filter(Boolean),
      });
      if (error) throw error;
      return estado;
    },
    onSuccess: (estado) => {
      toast.success(`Autoatendimento: ${ROTULO[estado].toLowerCase()}.`);
      setDigitados(null);
      void qc.invalidateQueries({ queryKey: ["autoatendimento", "config"] });
    },
    onError: (e) => toast.error(mensagemErro(e)),
  });
  // Quem não lê o WhatsApp não recebe a linha: para ele a chave não aparece.
  const estado = config.data?.estado;
  const podeMudar = hasPermission("whatsapp.manage");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          No WhatsApp
          {estado && (
            <Badge variant={estado === "desligada" ? "secondary" : "default"}>
              {ROTULO[estado]}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {config.isError && <p className="text-destructive">{mensagemErro(config.error)}</p>}
        <p className="text-muted-foreground">
          Ligado, o cliente escolhe o produto e a medida sozinho. O robô não diz preço: o orçamento
          espera a aprovação do gestor ou do administrador e depois é enviado pela equipe.
        </p>
        {estado && podeMudar && (
          <>
            <div className="space-y-1">
              <Label htmlFor="autoatendimento-numeros">
                Números de teste, separados por vírgula
              </Label>
              <Input
                id="autoatendimento-numeros"
                inputMode="tel"
                placeholder="DDD e celular"
                value={numeros}
                onChange={(e) => setDigitados(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {estado !== "desligada" && (
                <Button
                  variant="destructive"
                  disabled={salvar.isPending}
                  onClick={() => salvar.mutate("desligada")}
                >
                  Desligar
                </Button>
              )}
              <Button
                variant="outline"
                disabled={salvar.isPending || !numeros.trim()}
                onClick={() => salvar.mutate("teste")}
              >
                {estado === "teste" ? "Salvar números" : "Ligar só para teste"}
              </Button>
              {estado === "teste" && (
                <ConfirmarAcao
                  titulo="Ligar o autoatendimento para os clientes?"
                  descricao="Ele passa a responder sozinho quem escrever e ainda não falou com a equipe. Você pode desligar quando quiser."
                  rotuloConfirmar="Ligar para clientes"
                  aoConfirmar={() => salvar.mutate("ligada")}
                >
                  <Button disabled={salvar.isPending}>Ligar para clientes</Button>
                </ConfirmarAcao>
              )}
            </div>
          </>
        )}
        {(esperando.data ?? []).length > 0 && (
          <div className="space-y-1 border-t pt-3">
            <p className="font-medium">Esperando aprovação</p>
            {esperando.data!.map((o) => (
              <Link
                key={o.id}
                to="/orcamentos/$id"
                params={{ id: o.id }}
                className="block py-1 underline"
              >
                Orçamento nº {o.numero}
                {o.contato_nome ? `, ${o.contato_nome}` : ""}
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
