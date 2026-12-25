/* eslint-disable @typescript-eslint/no-explicit-any */
import { LinkDoRegistro } from "@/components/relacionados/link-do-registro";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { KpiCard } from "@/components/bex/KpiCard";
import { FalhaDeConsulta } from "@/components/whatsapp/falha-de-consulta";
import { AvisosEnviados } from "@/components/avisos/avisos-enviados";
import { AlertTriangle, BellRing, Check, CheckCheck, Clock, Trash2, UserX } from "lucide-react";
import { toast } from "sonner";
import { ehOrfao, resumoDaLimpeza, rotuloOrfao } from "@/domain/avisos/orfao";
import { avisoEspera } from "@/domain/whatsapp/horario-do-aviso";
import { DicaIcone } from "@/components/bex/Dica";
import { Carregando } from "@/components/bex/Carregando";

export const Route = createFileRoute("/_authenticated/avisos")({
  head: () => ({ meta: [{ title: "Avisos ao cliente — BEX PRINT OS" }] }),
  component: AvisosPage,
});

const dia = (d: string | null) => (d ? new Date(d).toLocaleDateString("pt-BR") : "—");

const ROTULO: Record<string, string> = {
  os_em_criacao: "Entrou em criação",
  parceiro_boas_vindas: "Boas-vindas ao parceiro",
  parceiro_acesso: "Acesso do parceiro",
  parceiro_aviso: "Aviso aos parceiros",
  parceiro_credito_vencendo: "Crédito do parceiro vencendo",
  usuario_boas_vindas: "Boas-vindas à equipe",
  alerta_equipe: "Aviso à equipe",
  aviso_grupo_equipe: "Aviso no grupo da equipe",
  aviso_gerente_privado: "Aviso privado ao gerente",
  cobranca_orcamento: "Cobrança de orçamento no grupo",
  os_arte_para_aprovar: "Arte pronta para aprovar",
  os_em_acabamento: "Entrou em acabamento",
  os_em_producao: "Entrou em produção",
  os_pronta_retirada: "Pronto para retirar",
  os_pronta_entrega: "Pronto para entregar",
  os_saiu_entrega: "Saiu para entrega",
  os_concluida: "Serviço concluído",
  orcamento_aprovado: "Orçamento aprovado",
};

function AvisosPage() {
  const qc = useQueryClient();
  const [aba, setAba] = useState<"pendentes" | "enviados">("pendentes");

  const pendentes = useQuery({
    queryKey: ["avisos-pendentes"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("vw_avisos_pendentes")
        .select("*")
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });
  const avisos = pendentes.data ?? [];
  const isLoading = pendentes.isPending;

  const recarregar = () => qc.invalidateQueries({ queryKey: ["avisos-pendentes"] });

  const avisar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.rpc as any)("avisar_manualmente", {
        p_id: id,
        p_observacao: "avisado à mão pela equipe",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Marcado como avisado à mão");
      recarregar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const cancelar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.rpc as any)("cancelar_aviso", { p_id: id, p_motivo: null });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Aviso cancelado");
      recarregar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const limparOrfaos = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase.rpc as any)("cancelar_avisos_orfaos");
      if (error) throw error;
      return data;
    },
    onSuccess: (r: any) => {
      // Contar o que a escrita fez, por tipo: "limpou" sem número esconde o
      // caso de zero, e "N sem cliente" mentia quando o motivo era outro.
      const n = Number(r?.cancelados ?? 0);
      if (n === 0) toast.info(resumoDaLimpeza(r));
      else toast.success(resumoDaLimpeza(r));
      recarregar();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Quem é órfão NÃO é decidido aqui: é a coluna motivo_orfao da view, a mesma
  // que a função de limpeza usa. Antes a tela olhava só para "tem cliente?", e
  // 7 avisos sobre OS apagadas apareciam como reais, com o botão "Já avisei".
  const orfaos = avisos.filter((a) => ehOrfao(a.motivo_orfao));
  const reais = avisos.filter((a) => !ehOrfao(a.motivo_orfao));
  const nuncaTentados = avisos.filter((a) => a.nunca_tentado).length;
  const canalOk = avisos[0]?.whatsapp_configurado ?? false;
  const maisAntigo = reais.reduce((m, a) => Math.max(m, Number(a.dias_parado ?? 0)), 0);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Avisos ao cliente"
        description="O que o sistema registrou que precisava ser comunicado: o que ainda não saiu e o que já saiu"
        actions={
          aba === "pendentes" && orfaos.length > 0 ? (
            <Button variant="outline" disabled={limparOrfaos.isPending} onClick={() => limparOrfaos.mutate()}>
              <Trash2 className="h-4 w-4 mr-1" /> Limpar {orfaos.length} órfão(s)
            </Button>
          ) : undefined
        }
      />

      <Tabs value={aba} onValueChange={(v) => setAba(v as "pendentes" | "enviados")}>
        <TabsList>
          <TabsTrigger value="pendentes">
            <BellRing className="mr-1 h-4 w-4" /> Pendentes{pendentes.isSuccess ? ` (${avisos.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="enviados">
            <CheckCheck className="mr-1 h-4 w-4" /> Enviados
          </TabsTrigger>
        </TabsList>
        <TabsContent value="enviados" className="mt-4">
          <AvisosEnviados />
        </TabsContent>
        <TabsContent value="pendentes" className="mt-4 space-y-6">
      {pendentes.isError && (
        <FalhaDeConsulta
          titulo="Não foi possível carregar os avisos pendentes"
          erro={pendentes.error}
          onTentarDeNovo={() => void pendentes.refetch()}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Avisos parados" value={String(avisos.length)} icon={BellRing} />
        <KpiCard label="Para avisar de verdade" value={String(reais.length)} icon={AlertTriangle} />
        <KpiCard label="Nunca tentados" value={String(nuncaTentados)} icon={Clock} />
        <KpiCard label="Mais antigo" value={maisAntigo > 0 ? `${maisAntigo} dias` : "—"} icon={Clock} />
      </div>

      {/* A causa raiz, dita uma vez e no topo. Sem isto a tela vira uma lista de
          tarefas eternas: a pessoa avisa à mão, e amanhã a fila enche de novo. */}
      {!canalOk && avisos.length > 0 && (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm flex gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Nenhum canal de envio está configurado</strong>, e é por isso que estes
            avisos nunca foram tentados — não é erro de envio, é ausência de canal. Nenhuma
            instância de WhatsApp está conectada. Enquanto isso não muda, esta tela é a
            lista de quem precisa ser avisado <em>à mão</em>, e a fila vai continuar
            enchendo a cada arte pronta, OS concluída e orçamento aprovado.
          </div>
        </div>
      )}

      {pendentes.isError ? null : isLoading ? (
        <Card>
          <CardContent className="p-4"><Carregando /></CardContent>
        </Card>
      ) : avisos.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhum aviso parado. Tudo que o sistema quis comunicar já saiu ou foi resolvido.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {[...reais, ...orfaos].map((a) => {
            const orfao = rotuloOrfao(a.motivo_orfao);
            return (
            <Card key={a.id} className={orfao ? "opacity-60" : ""}>
              <CardContent className="p-4 flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">
                      <LinkDoRegistro tipo="cliente" id={a.cliente_visivel ? a.cliente_id : null}>
                        {a.cliente ?? "sem cliente"}
                      </LinkDoRegistro>
                    </span>
                    <Badge variant="outline" className="font-normal">
                      {ROTULO[a.evento] ?? a.evento}
                    </Badge>
                    {orfao && (
                      <Badge variant="secondary" className="gap-1">
                        <UserX className="h-3 w-3" /> {orfao.curto}
                      </Badge>
                    )}
                    {orfao && (
                      <DicaIcone texto={orfao.explicacao} rotulo={orfao.curto} />
                    )}
                    {!orfao && a.status === "pendente" && avisoEspera(a.evento, new Date()) ? (
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" /> sai às 8h da manhã
                      </Badge>
                    ) : a.nunca_tentado && (
                      <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-500 hover:bg-amber-500/15">
                        nunca tentado
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {a.titulo && a.titulo !== "—" ? a.titulo : "—"}
                    {a.os_numero && (
                      <>
                        {" · "}
                        <LinkDoRegistro
                          tipo="os"
                          id={a.entidade === "ordem_servico" && a.entidade_existe ? a.entidade_id : null}
                        >
                          OS {a.os_numero}
                        </LinkDoRegistro>
                      </>
                    )}
                    {a.entidade === "orcamento" && a.entidade_existe && (
                      <>
                        {" · "}
                        <LinkDoRegistro tipo="orcamento" id={a.entidade_id}>
                          Orçamento
                        </LinkDoRegistro>
                      </>
                    )}
                    {a.destinatario && ` · ${a.destinatario}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Na fila desde {dia(a.created_at)} · {a.dias_parado} dia(s) · canal {a.canal}
                    {a.ultimo_erro && ` · último erro: ${a.ultimo_erro}`}
                  </p>
                  {orfao && <p className="text-xs text-muted-foreground">{orfao.explicacao}</p>}
                </div>

                <div className="flex gap-2">
                  {/* Órfão não tem "Já avisei": não há o que avisar sobre um
                      serviço apagado. Oferecer o botão era o caminho para
                      mandar mensagem ao cliente sobre algo que não existe. */}
                  {!orfao && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={avisar.isPending}
                      onClick={() => avisar.mutate(a.id)}
                    >
                      <Check className="h-3.5 w-3.5 mr-1" /> Já avisei
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Cancelar aviso"
                    disabled={cancelar.isPending}
                    onClick={() => cancelar.mutate(a.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
