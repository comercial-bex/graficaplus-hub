/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Carregando } from "@/components/bex/Carregando";
import { ConfirmarAcao } from "@/components/bex/ConfirmarAcao";
import { SectionHeader } from "@/components/bex/SectionHeader";
import { Button } from "@/components/ui/button";
import {
  TIPOS_DA_CARTEIRA,
  historicoDeTransferencias,
  resumoDaCarteira,
  situacaoDaPessoa,
  totalDaCarteira,
  type PessoaDaCarteira,
  type PreviaDaCarteira,
  type Quantos,
  type RegistroDeCarteira,
} from "@/domain/carteira/transferencia";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { dicaTela } from "@/lib/dicas";
import { mensagemErro } from "@/lib/erros";

export const Route = createFileRoute("/_authenticated/transferir-carteira")({
  head: () => ({ meta: [{ title: "Transferir carteira — BEX PRINT OS" }] }),
  component: TransferirCarteiraPage,
});

const CAMPO =
  "h-12 w-full rounded-md border border-input bg-background px-3 text-base text-foreground";
const CARTAO = "rounded-xl border border-border bg-card p-4 shadow-sm";

function Falha({ erro, aoTentar }: { erro: unknown; aoTentar: () => void }) {
  return (
    <div className={CARTAO} role="alert">
      <p className="text-base text-destructive">
        {mensagemErro(erro, "Não foi possível carregar.")}
      </p>
      <Button variant="outline" className="mt-3 h-11 text-base" onClick={aoTentar}>
        Tentar de novo
      </Button>
    </div>
  );
}

function TransferirCarteiraPage() {
  const { hasAnyRole } = useAuth();
  const podeTransferir = hasAnyRole(["admin", "gestor"]);
  const qc = useQueryClient();
  const [de, setDe] = useState("");
  const [para, setPara] = useState("");

  const pessoas = useQuery({
    queryKey: ["carteira-pessoas"],
    enabled: podeTransferir,
    queryFn: async (): Promise<PessoaDaCarteira[]> => {
      const { data, error } = await (supabase.rpc as any)("carteira_pessoas");
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error("O banco respondeu sem a lista da equipe.");
      return data as PessoaDaCarteira[];
    },
  });

  const previa = useQuery({
    queryKey: ["carteira-previa", de],
    enabled: podeTransferir && !!de,
    queryFn: async (): Promise<PreviaDaCarteira> => {
      const { data, error } = await (supabase.rpc as any)("carteira_previa", { p_de: de });
      if (error) throw error;
      if (!data?.assinatura) throw new Error("O banco respondeu sem a lista.");
      return data as PreviaDaCarteira;
    },
  });

  const historico = useQuery({
    queryKey: ["carteira-historico"],
    enabled: podeTransferir,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("logs_auditoria")
        .select("id, acao, created_at, detalhes")
        .eq("entidade", "carteira")
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return historicoDeTransferencias((data ?? []) as unknown as RegistroDeCarteira[]);
    },
  });

  const transferir = useMutation({
    mutationFn: async (assinatura: string) => {
      const { data, error } = await (supabase.rpc as any)("transferir_carteira", {
        p_de: de,
        p_para: para,
        p_assinatura: assinatura,
      });
      if (error) throw error;
      if (data?.ok !== true) throw new Error("O banco não confirmou a transferência.");
      return data as { quantos: Quantos; orcamentos_fora: number[] };
    },
    onSuccess: (r) => {
      toast.success(`Transferido: ${resumoDaCarteira(r.quantos)}.`);
      if (r.orcamentos_fora?.length) {
        toast.warning(
          `Ficaram com o vendedor antigo os orçamentos nº ${r.orcamentos_fora.join(", ")}.`,
        );
      }
      // Quem saiu fica sem nada em aberto e some da lista "De quem": limpa as duas escolhas.
      setDe("");
      setPara("");
    },
    onError: (e: unknown) => toast.error(mensagemErro(e)),
    onSettled: () => void qc.invalidateQueries(),
  });

  const desfazer = useMutation({
    mutationFn: async (registro: string) => {
      const { data, error } = await (supabase.rpc as any)("desfazer_transferencia_de_carteira", {
        p_registro: registro,
      });
      if (error) throw error;
      if (data?.ok !== true) throw new Error("O banco não confirmou.");
      return data as { quantos: Quantos };
    },
    onSuccess: (r) => toast.success(`Voltou: ${resumoDaCarteira(r.quantos)}.`),
    onError: (e: unknown) => toast.error(mensagemErro(e)),
    onSettled: () => void qc.invalidateQueries(),
  });

  if (!podeTransferir) {
    return (
      <p className="p-6 text-base text-foreground">
        Só administrador ou gestor transfere carteira.
      </p>
    );
  }

  const lista = pessoas.data ?? [];
  const origem = lista.find((p) => p.id === de);
  const destino = lista.find((p) => p.id === para);
  const quantos = previa.data
    ? (Object.fromEntries(
        TIPOS_DA_CARTEIRA.map((t) => [t.chave, previa.data[t.chave].length]),
      ) as Quantos)
    : null;
  const total = quantos ? totalDaCarteira(quantos) : 0;

  return (
    <div className="space-y-4 p-4 md:p-6">
      <SectionHeader
        breadcrumb="Clientes"
        title="Transferir carteira"
        description="Passe o que está em aberto de uma pessoa para outra. Nada muda antes de você confirmar."
        ajuda={dicaTela("/transferir-carteira")}
        legivel
      />

      {pessoas.isLoading ? (
        <Carregando />
      ) : pessoas.error ? (
        <Falha erro={pessoas.error} aoTentar={() => void pessoas.refetch()} />
      ) : (
        <div className={`${CARTAO} grid gap-4 md:grid-cols-2`}>
          <label className="space-y-1 text-base font-semibold text-foreground">
            <span>De quem</span>
            <select
              className={CAMPO}
              value={de}
              onChange={(e) => {
                setDe(e.target.value);
                setPara("");
              }}
            >
              <option value="">Escolha a pessoa</option>
              {lista
                .filter((p) => totalDaCarteira(p) > 0)
                .map((p) => {
                  const situacao = situacaoDaPessoa(p);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                      {situacao ? ` (${situacao})` : ""} — {p.orcamentos} orçamentos abertos
                    </option>
                  );
                })}
            </select>
          </label>
          <label className="space-y-1 text-base font-semibold text-foreground">
            <span>Para quem</span>
            <select
              className={CAMPO}
              value={para}
              onChange={(e) => setPara(e.target.value)}
              disabled={!de}
            >
              <option value="">Escolha quem vai receber</option>
              {lista
                .filter((p) => p.pode_receber && p.id !== de)
                .map((p) => {
                  const situacao = situacaoDaPessoa(p);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                      {situacao ? ` (${situacao})` : ""}
                    </option>
                  );
                })}
            </select>
          </label>
        </div>
      )}

      {!de ? null : previa.isLoading ? (
        <Carregando />
      ) : previa.error ? (
        <Falha erro={previa.error} aoTentar={() => void previa.refetch()} />
      ) : previa.data && quantos ? (
        <>
          <p className="text-base text-foreground">
            <strong>{origem?.nome}</strong> tem em aberto: {resumoDaCarteira(quantos)}. Orçamento
            aprovado, convertido, recusado ou vencido, ordens de serviço e histórico continuam como
            estão. Nenhum preço muda e nenhuma mensagem é enviada.
          </p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {TIPOS_DA_CARTEIRA.map((t) => (
              <section key={t.chave} className={CARTAO}>
                <h2 className="text-lg font-bold text-foreground">
                  {t.rotulo}: {quantos[t.chave]}
                </h2>
                {quantos[t.chave] === 0 ? (
                  <p className="mt-2 text-base text-foreground">Nada para passar.</p>
                ) : (
                  <ul
                    className="mt-2 max-h-72 divide-y divide-border overflow-y-auto"
                    tabIndex={0}
                    aria-label={t.rotulo}
                  >
                    {previa.data[t.chave].map((item) => (
                      <li key={item.id} className="py-2 text-base text-foreground">
                        {item.nome || "Sem nome"}
                        {item.situacao ? ` · ${item.situacao.replaceAll("_", " ")}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
          <ConfirmarAcao
            grande
            titulo={`Passar de ${origem?.nome ?? ""} para ${destino?.nome ?? ""}?`}
            descricao={`Vai passar: ${resumoDaCarteira(quantos)}. Dá para desfazer nesta tela.`}
            rotuloConfirmar="Transferir"
            aoConfirmar={() => transferir.mutate(previa.data.assinatura)}
          >
            <Button
              className="h-12 w-full text-base md:w-auto"
              disabled={!destino || total === 0 || transferir.isPending || previa.isFetching}
            >
              {transferir.isPending ? "Transferindo..." : "Conferi a lista, transferir"}
            </Button>
          </ConfirmarAcao>
        </>
      ) : null}

      <section className={CARTAO}>
        <h2 className="text-lg font-bold text-foreground">Transferências feitas</h2>
        {historico.isLoading ? (
          <Carregando />
        ) : historico.error ? (
          <Falha erro={historico.error} aoTentar={() => void historico.refetch()} />
        ) : (historico.data ?? []).length === 0 ? (
          <p className="mt-2 text-base text-foreground">Nenhuma até agora.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {(historico.data ?? []).map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-base text-foreground"
              >
                <span>
                  {new Date(r.created_at).toLocaleString("pt-BR", { timeZone: "America/Belem" })}:
                  de <strong>{r.detalhes?.de_nome}</strong> para{" "}
                  <strong>{r.detalhes?.para_nome}</strong> —{" "}
                  {resumoDaCarteira(r.detalhes?.quantos ?? {})}
                </span>
                {r.desfeita ? (
                  <span className="font-semibold">Desfeita</span>
                ) : (
                  <ConfirmarAcao
                    grande
                    titulo="Desfazer esta transferência?"
                    descricao="Volta só o que continua em aberto com quem recebeu. O que já foi aprovado, concluído, encerrado ou passado para outra pessoa fica como está."
                    rotuloConfirmar="Desfazer"
                    aoConfirmar={() => desfazer.mutate(r.id)}
                  >
                    <Button
                      variant="outline"
                      className="h-11 text-base"
                      disabled={desfazer.isPending}
                    >
                      Desfazer
                    </Button>
                  </ConfirmarAcao>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
