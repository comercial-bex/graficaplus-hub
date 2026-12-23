/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, PackageCheck, PackageMinus, Play } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { SeletorDeMaquina } from "@/components/painel/SeletorDeMaquina";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import {
  avisoDeClienteRetirou,
  avisoDeComecou,
  avisoDeTerminou,
  erroDeMaquina,
  horaDaOficina,
  ondeEstaRodando,
  passosDaOs,
  type ApontamentoAberto,
  type ClienteRetirou,
  type ComecouNaMaquina,
  type TerminouSoEstaMaquina,
} from "@/domain/os/comecar-na-maquina";

/**
 * Apontamento de um toque (08/12/2026): "Começar" e "Terminar" grandes na OS, no
 * painel da oficina, na ficha do quadro e na agenda de máquinas.
 *
 * Nada novo no banco por aqui: são as funções que já existiam
 * (`comecar_na_maquina`, `terminar_so_esta_maquina`, `cliente_retirou`).
 * Terminar não pede quantidade, como o "Terminei" do seletor; quem quiser
 * informar usa o cartão "Produção por máquina" da OS. Sem dinheiro na tela.
 */

export const BOTAO_GRANDE = "h-14 w-full text-base font-semibold";

/** Telas que mostram a máquina ou a OS: todas releem depois de um toque. */
function useReler() {
  const qc = useQueryClient();
  return (osId: string) => {
    for (const queryKey of [
      ["painel-producao"],
      ["kanban-os"],
      ["kanban-bloqueios"],
      ["maquinas-agenda"],
      ["os", osId],
      ["apontamentos", osId],
      ["historico-os", osId],
      ["resultado-os", osId],
      ["snapshot-os", osId],
      ["os-reservas-vivas", osId],
      ["relacionados", "entregas-da-os", osId],
    ]) {
      void qc.invalidateQueries({ queryKey });
    }
  };
}

function useToque() {
  const { canSeeFinancials, canSeePrices } = useAuth();
  const reler = useReler();
  const [ocupado, setOcupado] = useState(false);

  async function tocar<T>(
    osId: string,
    funcao: string,
    args: Record<string, unknown>,
    aviso: (r: T) => { titulo: string; descricao: string | null },
  ) {
    if (ocupado) return;
    setOcupado(true);
    try {
      const { data, error } = await (supabase.rpc as any)(funcao, args);
      if (error) {
        const e = erroDeMaquina(error, { canSeeFinancials, canSeePrices });
        toast.error(e.titulo, { description: e.descricao ?? undefined });
        return;
      }
      const dito = aviso(data as T);
      toast.success(dito.titulo, { description: dito.descricao ?? undefined });
    } catch (e) {
      toast.error(mensagemErro(e));
    } finally {
      setOcupado(false);
      reler(osId);
    }
  }

  return { ocupado, tocar };
}

/** Um "Terminar" para cada máquina aberta. Só para quem pode encerrar (`producao.finish`). */
export function BotoesTerminar({ abertos }: { abertos: ApontamentoAberto[] }) {
  const { hasPermission } = useAuth();
  const { ocupado, tocar } = useToque();
  if (!hasPermission("producao.finish")) return null;
  return (
    <>
      {abertos.map((a) => {
        // Sem OS ou sem máquina (apagada do cadastro) não há o que mandar para a função.
        if (!a.os_id || !a.maquina_id) return null;
        const nome = ondeEstaRodando([a])[0].maquina.curto;
        return (
          <Button
            key={a.id}
            type="button"
            className={BOTAO_GRANDE}
            disabled={ocupado}
            onClick={() =>
              tocar<TerminouSoEstaMaquina>(
                a.os_id!,
                "terminar_so_esta_maquina",
                { p_os_id: a.os_id, p_maquina_id: a.maquina_id },
                avisoDeTerminou,
              )
            }
          >
            <Check className="mr-2 h-5 w-5" aria-hidden />
            {ocupado ? "Aguarde..." : `Terminar · ${nome}`}
          </Button>
        );
      })}
    </>
  );
}

/** "Começar" já com a máquina escolhida (agenda de máquinas): um toque só. */
export function BotaoComecarNaMaquina({ osId, maquinaId }: { osId: string; maquinaId: string }) {
  const { hasPermission } = useAuth();
  const { ocupado, tocar } = useToque();
  if (!hasPermission("producao.start")) return null;
  return (
    <Button
      type="button"
      className={BOTAO_GRANDE}
      disabled={ocupado}
      onClick={() =>
        tocar<ComecouNaMaquina>(
          osId,
          "comecar_na_maquina",
          { p_os_id: osId, p_maquina_id: maquinaId },
          (r) => avisoDeComecou(r),
        )
      }
    >
      <Play className="mr-2 h-5 w-5" aria-hidden />
      {ocupado ? "Aguarde..." : "Começar"}
    </Button>
  );
}

type OsDoToque = {
  id: string;
  numero?: number | null;
  titulo?: string | null;
  status: string;
  precisa_entrega?: boolean | null;
  precisa_instalacao?: boolean | null;
  data_entrega_real?: string | null;
};

/** O bloco do alto da OS: o próximo toque de quem está na oficina ou no balcão. */
export function ApontamentoDeUmToque({
  os,
  aoBaixarMaterial,
}: {
  os: OsDoToque;
  /** Abre a janela da baixa. Só vem quando a pessoa pode baixar e a OS ainda não teve baixa. */
  aoBaixarMaterial?: () => void;
}) {
  const { hasPermission } = useAuth();
  const reler = useReler();
  const { ocupado, tocar } = useToque();
  const [escolhendo, setEscolhendo] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const consulta = useQuery({
    // A mesma chave e o mesmo formato da ficha do quadro.
    queryKey: ["painel-producao", "apontamentos-da-os", os.id],
    queryFn: async (): Promise<ApontamentoAberto[]> => {
      const { data, error } = await (supabase as any)
        .from("apontamentos_producao")
        .select("id, os_id, maquina_id, iniciado_em, maquinas(nome, tipo)")
        .eq("os_id", os.id)
        .is("finalizado_em", null)
        .order("iniciado_em", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ApontamentoAberto[];
    },
  });

  // Retirada já registrada (a data real não foi preenchida nas antigas): sem isto o
  // botão ficaria na tela só para responder que já estava registrada.
  const retiradaFeita = useQuery({
    queryKey: ["painel-producao", "retirada-da-os", os.id],
    enabled: os.status === "aguardando_retirada",
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await (supabase as any)
        .from("entregas_instalacoes")
        .select("id")
        .eq("os_id", os.id)
        .eq("tipo", "retirada")
        .eq("status", "concluida")
        .limit(1);
      if (error) throw error;
      return (data ?? []).length > 0;
    },
  });

  const abertos = consulta.data ?? [];
  const passos = passosDaOs(
    os,
    {
      podeApontar: hasPermission("producao.start"),
      podeFinalizar: hasPermission("producao.finish"),
    },
    abertos.length,
  );
  const maquina =
    passos.principal?.acao === "escolher_maquina" ? passos.principal : passos.secundario;
  const retirada = passos.principal?.acao === "cliente_retirou";
  const entregue = horaDaOficina(os.data_entrega_real);
  const podeTerminar = hasPermission("producao.finish") && abertos.length > 0;

  // Depois do "Terminar": é a hora em que quem usou o material sabe quanto usou.
  const trabalhada = useQuery({
    queryKey: ["painel-producao", "apontamento-terminado", os.id],
    enabled: !!aoBaixarMaterial,
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await (supabase as any)
        .from("apontamentos_producao")
        .select("id")
        .eq("os_id", os.id)
        .not("finalizado_em", "is", null)
        .limit(1);
      if (error) throw error;
      return (data ?? []).length > 0;
    },
  });
  const faltaBaixar = !!aoBaixarMaterial && trabalhada.data === true && abertos.length === 0;

  if (!maquina && !retirada && !podeTerminar && !entregue && !faltaBaixar) return null;

  return (
    <section
      aria-label="Apontamento"
      className="space-y-3 rounded-lg border border-border bg-card p-4"
    >
      {ondeEstaRodando(abertos).map((r) => (
        <p key={r.id} className="text-base font-medium">
          Rodando: {r.maquina.curto}
          {r.desde && ` desde ${r.desde}`}
        </p>
      ))}
      {entregue && <p className="text-base font-medium">Entregue ao cliente: {entregue}</p>}
      {!entregue && retirada && retiradaFeita.data && (
        <p className="text-base font-medium">Retirada já registrada. Falta fechar a OS.</p>
      )}
      {consulta.isError && (
        <p role="alert" className="text-base text-destructive">
          Não deu para ver se há máquina rodando: {mensagemErro(consulta.error)}
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <BotoesTerminar abertos={abertos} />
        {maquina && (
          <Button
            type="button"
            variant={abertos.length > 0 ? "outline" : "default"}
            className={BOTAO_GRANDE}
            disabled={consulta.isLoading}
            onClick={() => setEscolhendo(true)}
          >
            <Play className="mr-2 h-5 w-5" aria-hidden />
            {abertos.length > 0 ? "Outra máquina" : "Começar"}
          </Button>
        )}
        {faltaBaixar && (
          <Button type="button" variant="outline" className={BOTAO_GRANDE} onClick={aoBaixarMaterial}>
            <PackageMinus className="mr-2 h-5 w-5" aria-hidden />
            Confirmar material usado
          </Button>
        )}
        {retirada && !entregue && !retiradaFeita.data && (
          <Button
            type="button"
            className={BOTAO_GRANDE}
            disabled={ocupado || retiradaFeita.isLoading}
            onClick={() => setConfirmando(true)}
          >
            <PackageCheck className="mr-2 h-5 w-5" aria-hidden />
            {ocupado ? "Aguarde..." : "Cliente retirou"}
          </Button>
        )}
      </div>

      {/* Pergunta antes: a retirada pode fechar a OS, que não reabre, e o cliente é avisado. */}
      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              O cliente retirou a OS{os.numero ? ` ${os.numero}` : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              A retirada fica registrada com a data e a hora de agora. Se não houver pendência, a OS
              pode ser concluída, sem volta, e o cliente receber o aviso por WhatsApp.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                tocar<ClienteRetirou>(
                  os.id,
                  "cliente_retirou",
                  { p_os_id: os.id },
                  avisoDeClienteRetirou,
                )
              }
            >
              Sim, retirou
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SeletorDeMaquina
        os={escolhendo ? { id: os.id, numero: os.numero ?? null, titulo: os.titulo ?? null } : null}
        abertos={abertos}
        onFechar={() => {
          setEscolhendo(false);
          reler(os.id);
        }}
      />
    </section>
  );
}
