import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ConfirmarAcao } from "@/components/bex/ConfirmarAcao";
import {
  FUNCAO_DE_NOVA_APROVACAO,
  argumentosDaNovaAprovacao,
  mensagemDaFuncao,
} from "@/domain/orcamentos/acoes-do-orcamento";
import { lerRespostaDaNovaAprovacao } from "@/domain/orcamentos/nova-aprovacao";

/**
 * Botão "Pedir nova aprovação ao cliente" (16/12/2026), dentro da faixa "Mudou depois de aprovado".
 *
 * Quem decide é a função do banco `pedir_nova_aprovacao_do_orcamento`: confere permissão, situação, OS e se o
 * conteúdo mudou mesmo. A tela só confirma, chama e conta o resultado. Função ausente vira a mensagem simples
 * do módulo de ações, nunca um UPDATE direto. Nada aqui manda mensagem ao cliente.
 */
/** A função é nova e ainda não está nos tipos gerados do Supabase: a chamada é tipada aqui, sem `any`. */
type ChamadaDaFuncao = (
  funcao: string,
  argumentos: Record<string, unknown>,
) => Promise<{ data: unknown; error: unknown }>;

export function PedirNovaAprovacao({ orcamentoId }: { orcamentoId: string }) {
  const qc = useQueryClient();
  const [ocupado, setOcupado] = useState(false);

  async function pedir() {
    if (ocupado) return;
    setOcupado(true);
    try {
      // O tipo é trocado ANTES do bind: com as funções novas em types.ts, o bind do tipo gerado estoura o
      // limite do TypeScript (TS2589).
      const chamar = (supabase as unknown as { rpc: ChamadaDaFuncao }).rpc.bind(supabase);
      const { data, error } = await chamar(
        FUNCAO_DE_NOVA_APROVACAO,
        argumentosDaNovaAprovacao(orcamentoId),
      );
      if (error)
        return void toast.error(mensagemDaFuncao(error, "Não foi possível pedir nova aprovação."));
      const r = lerRespostaDaNovaAprovacao(data);
      if (r.tipo === "inesperado") toast.error(r.mensagem);
      else if (r.tipo === "sem_mudanca") toast.info(r.mensagem);
      else toast.success(r.mensagem);
      qc.invalidateQueries({ queryKey: ["orcamento", orcamentoId] });
      qc.invalidateQueries({ queryKey: ["orcamentos"] });
      qc.invalidateQueries({ queryKey: ["vw-aprovacoes-orcamento"] });
      qc.invalidateQueries({ queryKey: ["orcamento-aprovacoes"] });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <ConfirmarAcao
      grande
      titulo="Pedir nova aprovação ao cliente?"
      descricao="O orçamento volta para Enviado ao cliente e o link do cliente volta a aceitar resposta, com a validade contando de hoje. Nasce uma versão nova com o que está na tela agora. A aprovação anterior continua registrada no histórico, com o valor, a data e quem aprovou. Enquanto o cliente não responder, o orçamento não vira OS. Nenhuma mensagem é enviada agora: depois, mande ao cliente pelos botões de enviar de sempre."
      rotuloConfirmar="Pedir nova aprovação"
      aoConfirmar={pedir}
    >
      <Button
        className="h-11 md:h-10 text-base"
        disabled={ocupado}
        data-testid="acao-pedir-nova-aprovacao"
      >
        <RotateCcw className="h-4 w-4 mr-1" aria-hidden="true" /> Pedir nova aprovação ao cliente
      </Button>
    </ConfirmarAcao>
  );
}
