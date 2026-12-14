/* eslint-disable @typescript-eslint/no-explicit-any */
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Loader2, Paperclip } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { pedirEnvioDoComprovante, registrarComprovante, urlDoComprovante } from "@/lib/api/orcamento-comprovante.functions";
import {
  problemaNoComprovante,
  resumoDoEnvioDeComprovantes,
  rotuloDeAnexarComprovante,
  type ResultadoDoEnvioDeComprovante,
} from "@/domain/pagamento/comprovante";
import { situacaoDoPagamento } from "@/domain/pagamento/conferencia";
import { BotaoConferi, useConferenciaDeComprovantes } from "@/components/pagamento/conferencia-de-comprovantes";
import { VisualizadorDeArquivo } from "@/components/arquivos/visualizador-de-arquivo";

export type ComprovanteDoOrcamento = {
  id: string;
  nome: string;
  origem: "cliente" | "equipe";
  created_at: string;
  conferido_em: string | null;
};

export function useComprovantesDoOrcamento(orcamentoId: string) {
  return useQuery({
    queryKey: ["orcamento-comprovantes", orcamentoId],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("orcamento_comprovantes")
        .select("id, nome, origem, created_at, conferido_em")
        .eq("orcamento_id", orcamentoId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ComprovanteDoOrcamento[];
    },
  });
}

/**
 * Comprovantes do orçamento: lista, vê dentro do sistema e anexa quantos forem precisos (foto ou PDF).
 * Quem anexa é decidido aqui, pela MESMA regra do servidor (`equipePode`), e não pelo andamento do
 * orçamento: o segundo comprovante (metade em Pix, metade no cartão) chega depois que ele já fechou.
 */
export function ComprovantesDoOrcamento({ orcamentoId }: { orcamentoId: string }) {
  const qc = useQueryClient();
  const lista = useComprovantesDoOrcamento(orcamentoId);
  const { hasPermission } = useAuth();
  const conferencia = useConferenciaDeComprovantes(
    orcamentoId,
    hasPermission("pagamentos.confirm") || hasPermission("financeiro.read"),
  );
  const grupo = conferencia.data?.[0];
  const situacao = grupo ? situacaoDoPagamento(grupo) : null;
  const entrada = useRef<HTMLInputElement>(null);
  const podeAnexar = hasPermission("orcamentos.update") || hasPermission("pagamentos.confirm");
  const [enviando, setEnviando] = useState<{ atual: number; total: number } | null>(null);
  const [vendo, setVendo] = useState<{ titulo: string; nome: string; url: string } | null>(null);

  async function enviarUm(arquivo: File): Promise<string | null> {
    const dados = { nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size };
    const problema = problemaNoComprovante(dados);
    if (problema) return problema;
    try {
      const pedido = await pedirEnvioDoComprovante({ data: { orcamentoId, ...dados } });
      const { error } = await supabase.storage.from("comprovantes").uploadToSignedUrl(pedido.caminho, pedido.token, arquivo, {
        contentType: arquivo.type,
      });
      if (error) throw error;
      await registrarComprovante({ data: { orcamentoId, caminho: pedido.caminho, ...dados } });
      return null;
    } catch (e) {
      return mensagemErro(e, "Não foi possível anexar o comprovante");
    }
  }

  // Um por vez, pelo mesmo caminho de sempre; a falha de um não derruba os outros.
  async function enviar(arquivos: File[]) {
    if (arquivos.length === 0) return;
    const resultados: ResultadoDoEnvioDeComprovante[] = [];
    try {
      for (const [i, arquivo] of arquivos.entries()) {
        setEnviando({ atual: i + 1, total: arquivos.length });
        resultados.push({ nome: arquivo.name, erro: await enviarUm(arquivo) });
      }
    } finally {
      setEnviando(null);
      if (entrada.current) entrada.current.value = "";
    }
    const resumo = resumoDoEnvioDeComprovantes(resultados);
    if (resumo.tipo === "ok") toast.success(resumo.texto);
    else if (resumo.tipo === "parcial") toast.warning(resumo.texto);
    else toast.error(resumo.texto);
    if (resumo.tipo !== "falha") {
      await qc.invalidateQueries({ queryKey: ["orcamento-comprovantes", orcamentoId] });
    }
  }

  async function ver(c: ComprovanteDoOrcamento) {
    try {
      const r = await urlDoComprovante({ data: { id: c.id } });
      setVendo({ titulo: `Comprovante · ${c.nome}`, nome: r.nome, url: r.url });
    } catch (e) {
      toast.error(mensagemErro(e, "Não foi possível abrir o comprovante"));
    }
  }

  const itens = lista.data ?? [];
  return (
    <div className="space-y-2" data-testid="comprovantes-do-orcamento">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base font-medium">Comprovantes do pagamento</p>
        {podeAnexar && (
          <>
            <input
              ref={entrada}
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp,image/heic"
              multiple
              className="hidden"
              onChange={(e) => void enviar(Array.from(e.target.files ?? []))}
            />
            <Button type="button" variant="outline" className="min-h-11 text-base" disabled={!!enviando} onClick={() => entrada.current?.click()}>
              {enviando ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Paperclip className="mr-1.5 h-4 w-4" />}
              {enviando
                ? enviando.total > 1
                  ? `Enviando ${enviando.atual} de ${enviando.total}…`
                  : "Enviando…"
                : rotuloDeAnexarComprovante(itens.length)}
            </Button>
          </>
        )}
      </div>
      {itens.length === 0 ? (
        <p className="text-base text-foreground">Nenhum comprovante anexado. Pix ou cartão pagos por fora precisam do comprovante.</p>
      ) : (
        <ul className="space-y-1">
          {itens.map((c) => {
            const quem = grupo?.comprovantes.find((x) => x.id === c.id)?.conferido_por_nome;
            return (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-2 text-base">
                <span className="min-w-0 break-words">
                  {c.nome}{" "}
                  <Badge variant={c.origem === "cliente" ? "default" : "secondary"} className="ml-1 text-base font-normal">
                    {c.origem === "cliente" ? "enviado pelo cliente" : "anexado pela equipe"}
                  </Badge>
                  <span className="ml-2 text-base text-foreground">
                    {new Date(c.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                  {c.conferido_em && (
                    <span className="block text-base text-foreground">
                      Conferido em {new Date(c.conferido_em).toLocaleDateString("pt-BR")}
                      {quem ? ` por ${quem}` : ""}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-2">
                  <Button type="button" variant="ghost" className="min-h-11 min-w-11" aria-label="Ver o comprovante" onClick={() => void ver(c)}>
                    <Eye className="h-4 w-4" />
                  </Button>
                  <BotaoConferi id={c.id} conferido={!!c.conferido_em} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {situacao && (
        <p className="text-base text-foreground">
          {situacao.texto}
          {situacao.tipo !== "registrado" && hasPermission("pagamentos.confirm") && " Conferi não registra pagamento."}
        </p>
      )}
      {conferencia.isError && (
        <p className="text-base text-destructive">Não consegui ver se já há pagamento: {mensagemErro(conferencia.error)}</p>
      )}
      <VisualizadorDeArquivo alvo={vendo} onFechar={() => setVendo(null)} />
    </div>
  );
}
