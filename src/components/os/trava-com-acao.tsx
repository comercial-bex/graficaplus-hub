import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { acaoDaTrava, saidaDaTrava } from "@/domain/os/acao-da-trava";
import { bloqueiosSemDinheiro } from "@/domain/os/bloqueio-sem-dinheiro";
import { etapaDe } from "@/domain/os/etapas";
import type { BloqueioOs } from "@/components/kanban/cartao-os";
import { AceiteDaArteRapido } from "@/components/kanban/aceite-da-arte-rapido";
import {
  AutorizarMargemBaixa,
  AutorizarSaldoDevedor,
  PedirAoGestor,
  ValidarAtendimento,
} from "@/components/kanban/aval-do-gestor";

/**
 * A trava com o botão que a resolve (23/12/2026).
 *
 * A ficha do Quadro já tinha um botão por pendência; a tela da OS e o "Finalizar o pedido" só tinham o texto, e as
 * travas de concluir sumiam num aviso. Agora as três telas dão saída: resolve ali mesmo, leva ao lugar certo ou, se a
 * pessoa não pode, diz a quem pedir. O banco confere de novo em todos os casos.
 */
type OsDaTrava = { id: string; numero?: number | null; designer_id?: string | null };

export function TravaComAcao({
  trava,
  os,
  aoResolver,
  aoSair,
}: {
  trava: BloqueioOs;
  os: OsDaTrava;
  aoResolver?: () => void;
  /** Antes de ir para outra parte da OS ou outra tela: fecha o diálogo que está por cima. */
  aoSair?: () => void;
}) {
  const { hasRole, hasPermission, canSeeFinancials } = useAuth();
  const [aceite, setAceite] = useState(false);
  const gestor = hasRole("gestor");
  const acao = acaoDaTrava(trava.codigo, gestor);
  // Quem move o quadro (atendimento e gestão) conversa com o gestor sobre dinheiro; quem cria ou produz, não.
  const atende = hasPermission("kanban.move");
  const saida = saidaDaTrava(trava.codigo, {
    verFinanceiro: canSeeFinancials,
    atender: atende,
    editar: hasPermission("os.update") && atende,
    trocarResponsavel: hasPermission("os.assign"),
  });

  return (
    <li className="flex gap-2 rounded-md border border-[color:var(--bex-amber)]/40 bg-[color:var(--bex-amber)]/10 p-3 text-sm">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--bex-amber)]" aria-hidden />
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <strong>{trava.titulo}</strong>
          {trava.resolver && <span className="block text-xs text-muted-foreground">{trava.resolver}</span>}
        </div>
        <div className="flex flex-wrap items-start gap-2 empty:hidden">
          {acao === "validar_atendimento" && <ValidarAtendimento os={os} aoValidar={aoResolver} />}
          {acao === "pedir_validacao_ao_gestor" && (
            <PedirAoGestor osId={os.id} assunto="atendimento" rotulo="Pedir a validação ao gestor" />
          )}
          {trava.codigo === "arte_nao_aprovada" &&
            (hasPermission("os.update") ? (
              <AceiteDaArteRapido osId={os.id} aberto={aceite} onAbertoChange={setAceite} />
            ) : (
              <p className="text-xs text-muted-foreground">Peça ao atendimento para registrar o aceite do cliente.</p>
            ))}
          {saida?.tipo === "parte" && (
            <Button asChild size="sm" variant="outline">
              <Link to="/os/$id" params={{ id: os.id }} search={{ ir: saida.parte }} onClick={aoSair}>
                {saida.rotulo}
              </Link>
            </Button>
          )}
          {saida?.tipo === "tela" && (
            <Button asChild size="sm" variant="outline">
              <Link to={saida.para} onClick={aoSair}>
                {saida.rotulo}
              </Link>
            </Button>
          )}
          {saida?.tipo === "pedir" && <p className="text-xs text-muted-foreground">{saida.texto}</p>}
          {trava.codigo === "sem_pagamento" &&
            (gestor ? (
              <AutorizarSaldoDevedor osId={os.id} />
            ) : atende ? (
              <PedirAoGestor osId={os.id} assunto="saldo_devedor" rotulo="Vai ficar devendo: pedir ao gestor" />
            ) : null)}
          {trava.codigo === "margem_baixa" &&
            (gestor ? (
              <AutorizarMargemBaixa osId={os.id} />
            ) : atende ? (
              <PedirAoGestor osId={os.id} assunto="margem_baixa" rotulo="Pedir ao gestor para liberar" />
            ) : null)}
        </div>
      </div>
    </li>
  );
}

/** Na tela da OS, antes da produção: o que falta para ela andar, sem precisar tentar mudar a etapa para descobrir. */
export function OQueFaltaNaOs({ os }: { os: OsDaTrava & { status: string } }) {
  const { canSeeFinancials, canSeePrices } = useAuth();
  const antesDaProducao = ["entrada", "validado", "pre_impressao"].includes(etapaDe(os.status) ?? "");
  const travas = useQuery({
    // Começa por "kanban-bloqueios": todo botão que resolve uma trava já refaz as consultas com esse começo.
    queryKey: ["kanban-bloqueios", "tela-da-os", os.id, os.status],
    enabled: antesDaProducao,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("os_bloqueios_para", {
        os_id: os.id,
        novo_status: "aguardando_producao",
      });
      if (error) throw error;
      return bloqueiosSemDinheiro((data ?? []) as BloqueioOs[], canSeeFinancials, canSeePrices);
    },
  });
  if (!antesDaProducao || travas.isPending) return null;
  if (travas.error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Não consegui conferir o que falta nesta OS: {mensagemErro(travas.error)}
      </p>
    );
  }
  const lista = travas.data ?? [];
  return (
    <section aria-labelledby="falta-na-os" className="space-y-2 rounded-lg border border-border bg-card p-4">
      <h2 id="falta-na-os" className="text-base font-semibold">
        {lista.length === 0 ? "Pronta para a fila de produção" : `O que falta para produzir (${lista.length})`}
      </h2>
      {lista.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-[color:var(--status-positive)]" aria-hidden /> Nada pendente.
        </p>
      ) : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {lista.map((t) => (
            <TravaComAcao key={t.codigo} trava={t} os={os} />
          ))}
        </ul>
      )}
    </section>
  );
}
