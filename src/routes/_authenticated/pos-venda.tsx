/* eslint-disable @typescript-eslint/no-explicit-any */
import { LinkDoRegistro } from "@/components/relacionados/link-do-registro";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { dicaTela } from "@/lib/dicas";
import { StatusChip } from "@/components/bex/StatusChip";
import { KpiCard } from "@/components/bex/KpiCard";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { acionarEnvio } from "@/components/whatsapp/usar-caixa-de-entrada";
import { desfechoDoEnvio } from "@/domain/whatsapp/caixa-de-entrada";
import { podeEnviarPesquisa, situacaoDaPesquisa } from "@/domain/pos-venda/pesquisa";
import { enviarPesquisaAoCliente } from "@/lib/api/pesquisa.functions";
import { Textarea } from "@/components/ui/textarea";
import { Star, Smile, Meh, Frown, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/erros";
import { Carregando } from "@/components/bex/Carregando";

export const Route = createFileRoute("/_authenticated/pos-venda")({
  head: () => ({ meta: [{ title: "Pós-venda / NPS — BEX PRINT OS" }] }),
  component: PosVendaPage,
  errorComponent: ({ error }) => (
    <div className="p-6 text-destructive">Erro: {(error as Error).message}</div>
  ),
});

function PosVendaPage() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const podeMandar = hasPermission("whatsapp.reply");
  const [paraEnviar, setParaEnviar] = useState<any | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [selectedPesquisa, setSelectedPesquisa] = useState<string | null>(null);
  const [nota, setNota] = useState<number | null>(null);
  const [comentario, setComentario] = useState("");

  const {
    data: pesquisas = [],
    isLoading: carregandoPesquisas,
    error: erroPesquisas,
  } = useQuery({
    queryKey: ["pos-venda-pesquisas"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("pos_venda_pesquisas")
        .select("*, ordens_servico(numero, titulo), clientes(nome, whatsapp_principal, telefone)")
        .order("agendada_para", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const {
    data: respostas = [],
    isLoading: carregandoRespostas,
    error: erroRespostas,
  } = useQuery({
    queryKey: ["pos-venda-respostas"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("pos_venda_respostas")
        .select("*, pos_venda_pesquisas(os_id, ordens_servico(numero, titulo))")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const nps = (() => {
    const validas = respostas.filter((r: any) => r.nota != null);
    if (validas.length === 0) return null;
    const p = validas.filter((r: any) => r.nps_classificacao === "promotor").length;
    const d = validas.filter((r: any) => r.nps_classificacao === "detrator").length;
    return Math.round(((p - d) / validas.length) * 100);
  })();

  const totais = {
    agendadas: pesquisas.filter((p: any) => p.status === "agendada").length,
    enviadas: pesquisas.filter((p: any) => p.status === "enviada").length,
    respondidas: respostas.length,
    promotores: respostas.filter((r: any) => r.nps_classificacao === "promotor").length,
    detratores: respostas.filter((r: any) => r.nps_classificacao === "detrator").length,
  };

  async function enviarResposta() {
    if (!selectedPesquisa || nota == null) {
      return toast.error("Selecione uma pesquisa e uma nota");
    }
    const pesquisa = pesquisas.find((p: any) => p.id === selectedPesquisa);
    const { error } = await (supabase as any).from("pos_venda_respostas").insert({
      pesquisa_id: selectedPesquisa,
      cliente_id: pesquisa?.cliente_id,
      nota,
      comentario: comentario || null,
    });
    if (error) return toast.error(mensagemErro(error));
    // A pesquisa vira "respondida" no banco (tg_resposta_fecha_a_pesquisa).
    toast.success("Resposta registrada");
    setSelectedPesquisa(null);
    setNota(null);
    setComentario("");
    qc.invalidateQueries({ queryKey: ["pos-venda-pesquisas"] });
    qc.invalidateQueries({ queryKey: ["pos-venda-respostas"] });
  }

  /** Só depois da confirmação: esta é a mensagem que chega ao WhatsApp do cliente. */
  async function enviarPesquisa() {
    if (!paraEnviar || enviando) return;
    setEnviando(true);
    try {
      const r = await enviarPesquisaAoCliente({ data: { pesquisaId: paraEnviar.id } });
      const d = desfechoDoEnvio(await acionarEnvio(), r.filaId, r.mensagemId);
      if (d.tom === "sucesso") toast.success("Pesquisa enviada ao cliente.");
      else if (d.tom === "erro") toast.error(d.texto);
      else toast.warning(d.texto);
    } catch (e) {
      toast.error(mensagemErro(e, "Não foi possível enviar a pesquisa"));
    } finally {
      setEnviando(false);
      setParaEnviar(null);
      qc.invalidateQueries({ queryKey: ["pos-venda-pesquisas"] });
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        ajuda={dicaTela("/pos-venda")}
        breadcrumb="Vendas"
        title="Pós-venda & NPS"
        description="A pesquisa nasce quando a OS é concluída. Envie pelo WhatsApp e o cliente responde pelo link."
        actions={
          <StatusChip
            label={`NPS: ${nps ?? "—"}`}
            tone={nps != null && nps >= 50 ? "lime" : "cyan"}
          />
        }
      />

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Agendadas" value={totais.agendadas} icon={TrendingUp} tone="cyan" />
        <KpiCard label="Respondidas" value={totais.respondidas} icon={Star} tone="lime" />
        <KpiCard label="Promotores" value={totais.promotores} icon={Smile} tone="lime" />
        <KpiCard
          label="Detratores"
          value={totais.detratores}
          icon={Frown}
          tone={totais.detratores > 0 ? "magenta" : "muted"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pesquisas agendadas / a enviar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {carregandoPesquisas ? (
              <Carregando />
            ) : erroPesquisas ? (
              <p className="text-sm text-destructive text-center py-6">
                {mensagemErro(erroPesquisas)}
              </p>
            ) : pesquisas.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                Nenhuma pesquisa. Elas são criadas automaticamente ao fechar OS.
              </p>
            ) : (
              pesquisas.map((p: any) => (
                <div
                  key={p.id}
                  className={`rounded border p-3 cursor-pointer ${
                    selectedPesquisa === p.id ? "border-primary bg-muted/50" : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => p.status !== "respondida" && setSelectedPesquisa(p.id)}
                  onKeyDown={(e) =>
                    e.key === "Enter" &&
                    e.target === e.currentTarget &&
                    p.status !== "respondida" &&
                    setSelectedPesquisa(p.id)
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">
                        <LinkDoRegistro tipo="os" id={p.ordens_servico?.numero ? p.os_id : null}>
                          OS #{p.ordens_servico?.numero ?? "—"}
                        </LinkDoRegistro>{" "}
                        · {p.ordens_servico?.titulo ?? ""}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        <LinkDoRegistro tipo="cliente" id={p.clientes?.nome ? p.cliente_id : null}>
                          {p.clientes?.nome ?? "—"}
                        </LinkDoRegistro>{" "}
                        · {p.tipo === "satisfacao" ? "satisfação" : p.tipo} · agendada{" "}
                        {p.agendada_para
                          ? new Date(p.agendada_para).toLocaleDateString("pt-BR")
                          : "—"}
                      </div>
                      {p.status === "falhou" && p.erro_envio && (
                        <div className="text-xs text-destructive">Não saiu: {p.erro_envio}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusChip {...situacaoDaPesquisa(p.status)} />
                      {podeMandar && podeEnviarPesquisa(p.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setParaEnviar(p);
                          }}
                        >
                          {p.status === "falhou" ? "Enviar de novo" : "Enviar"}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {selectedPesquisa ? "Registrar resposta NPS" : "Histórico de respostas"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedPesquisa ? (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-muted-foreground mb-2 font-mono">
                    "Em uma escala de 0 a 10, quanto você recomendaria a BEX Print?"
                  </div>
                  <div className="grid grid-cols-11 gap-1">
                    {Array.from({ length: 11 }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setNota(i)}
                        className={`h-10 rounded font-mono text-sm font-bold transition-colors ${
                          nota === i
                            ? i >= 9
                              ? "bg-[color:var(--bex-lime)] text-black"
                              : i >= 7
                                ? "bg-[color:var(--bex-cyan)] text-black"
                                : "bg-[color:var(--bex-magenta)] text-white"
                            : "bg-muted hover:bg-muted/70"
                        }`}
                      >
                        {i}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-1 font-mono">
                    <span>Nada provável</span>
                    <span>Extremamente provável</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-mono uppercase text-muted-foreground">
                    Comentário
                  </label>
                  <Textarea
                    value={comentario}
                    onChange={(e) => setComentario(e.target.value)}
                    rows={3}
                    placeholder="O que motivou a nota?"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setSelectedPesquisa(null)}>
                    Cancelar
                  </Button>
                  <Button onClick={enviarResposta} disabled={nota == null}>
                    Registrar resposta
                  </Button>
                </div>
              </div>
            ) : carregandoRespostas ? (
              <Carregando />
            ) : erroRespostas ? (
              <p className="text-sm text-destructive text-center py-6">
                {mensagemErro(erroRespostas)}
              </p>
            ) : respostas.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                Sem respostas registradas.
              </p>
            ) : (
              <div className="space-y-2">
                {respostas.slice(0, 20).map((r: any) => (
                  <div key={r.id} className="rounded border p-3 text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        {r.nps_classificacao === "promotor" && (
                          <Smile className="h-4 w-4 text-[color:var(--bex-lime)]" />
                        )}
                        {r.nps_classificacao === "neutro" && (
                          <Meh className="h-4 w-4 text-[color:var(--bex-cyan)]" />
                        )}
                        {r.nps_classificacao === "detrator" && (
                          <Frown className="h-4 w-4 text-[color:var(--bex-magenta)]" />
                        )}
                        <span className="font-mono text-lg font-bold">{r.nota}</span>
                        <StatusChip
                          label={r.nps_classificacao ?? "—"}
                          tone={
                            r.nps_classificacao === "promotor"
                              ? "lime"
                              : r.nps_classificacao === "detrator"
                                ? "magenta"
                                : "cyan"
                          }
                        />
                      </div>
                      <span className="text-xs text-muted-foreground font-mono">
                        <LinkDoRegistro
                          tipo="os"
                          id={
                            r.pos_venda_pesquisas?.ordens_servico?.numero
                              ? r.pos_venda_pesquisas.os_id
                              : null
                          }
                        >
                          OS #{r.pos_venda_pesquisas?.ordens_servico?.numero ?? "—"}
                        </LinkDoRegistro>
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {r.origem === "cliente"
                        ? "Respondida pelo cliente"
                        : "Registrada pela equipe"}
                    </div>
                    {r.comentario && (
                      <div className="text-xs text-foreground italic">"{r.comentario}"</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={paraEnviar !== null}
        onOpenChange={(aberto) => !aberto && !enviando && setParaEnviar(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg">
              Enviar a pesquisa pelo WhatsApp?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {paraEnviar?.clientes?.nome ?? "O cliente"} vai receber agora, em{" "}
              {paraEnviar?.clientes?.whatsapp_principal?.trim() ||
                paraEnviar?.clientes?.telefone?.trim() ||
                "seu número do cadastro"}
              , uma mensagem com o link para avaliar a OS #
              {paraEnviar?.ordens_servico?.numero ?? "—"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              className="h-11 text-base"
              disabled={enviando}
              onClick={() => setParaEnviar(null)}
            >
              Cancelar
            </Button>
            <Button
              className="h-11 text-base"
              disabled={enviando}
              onClick={() => void enviarPesquisa()}
            >
              {enviando ? "Enviando…" : "Enviar ao cliente"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
