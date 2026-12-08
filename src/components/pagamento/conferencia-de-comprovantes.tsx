/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Eye } from "lucide-react";
import { toast } from "sonner";

import { VisualizadorDeArquivo } from "@/components/arquivos/visualizador-de-arquivo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { situacaoDoPagamento, type GrupoDeConferencia } from "@/domain/pagamento/conferencia";
import { supabase } from "@/integrations/supabase/client";
import { urlDoComprovante } from "@/lib/api/orcamento-comprovante.functions";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";

/** `orcamentoId` nulo traz só os pendentes de todos os orçamentos (pede financeiro.read). */
export function useConferenciaDeComprovantes(orcamentoId: string | null, ativo: boolean) {
  return useQuery({
    // Mesmo prefixo da lista do orçamento: anexar, conferir e dar baixa atualizam isto.
    queryKey: ["orcamento-comprovantes", orcamentoId ?? "pendentes", "conferencia"],
    enabled: ativo,
    // A frase fala de dinheiro: ao voltar para a tela, pergunta de novo.
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("comprovantes_para_conferir", {
        p_orcamento_id: orcamentoId,
      });
      if (error) throw error;
      return (data ?? []) as GrupoDeConferencia[];
    },
  });
}

/** Só marca que alguém olhou o arquivo. Não lança nem confirma pagamento. */
export function BotaoConferi({ id, conferido }: { id: string; conferido: boolean }) {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const gravar = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase.rpc as any)("conferir_comprovante_do_orcamento", {
        p_id: id,
        p_conferido: !conferido,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(
        conferido
          ? "Conferência desfeita"
          : "Comprovante conferido. Nenhum pagamento foi lançado por este botão.",
      );
      await qc.invalidateQueries({ queryKey: ["orcamento-comprovantes"] });
    },
    onError: (e) => toast.error(mensagemErro(e, "Não foi possível registrar a conferência")),
  });
  if (!hasPermission("pagamentos.confirm")) return null;
  return (
    <Button
      type="button"
      variant={conferido ? "outline" : "default"}
      className="min-h-11 text-base"
      disabled={gravar.isPending}
      onClick={() => gravar.mutate()}
    >
      {conferido ? (
        "Desfazer"
      ) : (
        <>
          <Check className="mr-1.5 h-4 w-4" /> Conferi
        </>
      )}
    </Button>
  );
}

/** A fila do financeiro em Contas a receber. Nasce recolhida para não empurrar as contas. */
export function ComprovantesAConferir() {
  const lista = useConferenciaDeComprovantes(null, true);
  const [aberta, setAberta] = useState(false);
  const [vendo, setVendo] = useState<{ titulo: string; nome: string; url: string } | null>(null);

  async function ver(id: string) {
    try {
      const r = await urlDoComprovante({ data: { id } });
      setVendo({ titulo: `Comprovante · ${r.nome}`, nome: r.nome, url: r.url });
    } catch (e) {
      toast.error(mensagemErro(e, "Não foi possível abrir o comprovante"));
    }
  }

  if (lista.isError) {
    return (
      <p className="text-base text-destructive">
        Não consegui carregar os comprovantes a conferir: {mensagemErro(lista.error)}
      </p>
    );
  }
  const grupos = lista.data ?? [];
  const total = grupos.reduce((n, g) => n + g.comprovantes.length, 0);
  if (total === 0) return null;

  return (
    <Card data-testid="comprovantes-a-conferir">
      <CardContent className="space-y-3 p-4 text-base text-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">Comprovantes a conferir: {total}</p>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 text-base"
            aria-expanded={aberta}
            onClick={() => setAberta((v) => !v)}
          >
            {aberta ? "Esconder" : "Mostrar"}
          </Button>
        </div>
        {aberta &&
          grupos.map((g) => {
            const situacao = situacaoDoPagamento(g);
            return (
              <div key={g.orcamento_id} className="space-y-2 rounded-md border p-3">
                <Link
                  to="/orcamentos/$id"
                  params={{ id: g.orcamento_id }}
                  className="font-medium underline underline-offset-2"
                >
                  Orçamento nº {g.numero}
                  {g.cliente ? ` · ${g.cliente}` : ""}
                  {g.os_numero ? ` · OS nº ${g.os_numero}` : ""}
                </Link>
                <p>{situacao.texto}</p>
                {situacao.tipo !== "registrado" && (
                  <p className="font-medium">
                    Conferir não lança o pagamento, e o item sai desta lista.
                  </p>
                )}
                {g.comprovantes.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-t pt-2"
                  >
                    <span className="min-w-0 break-words">
                      {c.nome} ·{" "}
                      {c.origem === "cliente" ? "enviado pelo cliente" : "anexado pela equipe"} ·{" "}
                      {new Date(c.created_at).toLocaleDateString("pt-BR")}
                    </span>
                    <span className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 text-base"
                        onClick={() => void ver(c.id)}
                      >
                        <Eye className="mr-1.5 h-4 w-4" /> Ver
                      </Button>
                      <BotaoConferi id={c.id} conferido={false} />
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        <VisualizadorDeArquivo alvo={vendo} onFechar={() => setVendo(null)} />
      </CardContent>
    </Card>
  );
}
