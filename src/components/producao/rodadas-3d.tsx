/* eslint-disable @typescript-eslint/no-explicit-any -- função nova ainda fora de types.ts */
import { useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LinkDoRegistro } from "@/components/relacionados/link-do-registro";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  agruparRodadas,
  numeroBr,
  problemaNoRegistro,
  type GrupoDeRodadas,
} from "@/domain/impressao3d/rodadas";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";

/** As rodadas de cada OS numa linha só, com um botão que registra várias de uma vez e baixa o filamento. */
export function Rodadas3D({
  jobs,
  selecionada,
  onVerUmaAUma,
}: {
  jobs: any[];
  selecionada: string | null;
  onVerUmaAUma: (chave: string) => void;
}) {
  const { hasPermission } = useAuth();
  const podeRegistrar = hasPermission("impressao3d.production.update");
  const grupos = useMemo(() => agruparRodadas(jobs), [jobs]);
  const [registrando, setRegistrando] = useState<GrupoDeRodadas | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Rodadas por OS</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {grupos.map((g) => {
          const registraveis = g.faltam + g.semRegistro;
          return (
            <div
              key={g.chave}
              className="flex flex-wrap items-center justify-between gap-3 rounded border p-3"
            >
              <div className="min-w-0 flex-1 basis-60 space-y-1">
                <div className="truncate font-medium">
                  <LinkDoRegistro tipo="os" id={g.numero ? g.osId : null}>
                    OS #{g.numero ?? "—"}
                  </LinkDoRegistro>{" "}
                  · {g.titulo}
                </div>
                <Progress
                  value={g.total ? (g.feitas / g.total) * 100 : 0}
                  aria-label={`${g.feitas} de ${g.total} rodadas impressas`}
                  className="h-2"
                />
                <div className="text-xs text-muted-foreground">
                  {g.feitas} de {g.total} rodadas impressas
                  {g.falhas > 0 ? ` · ${g.falhas} com falha` : ""}
                  {g.gramasPorRodada > 0
                    ? ` · ${g.gramasPorRodada.toLocaleString("pt-BR")} g por rodada`
                    : ""}
                </div>
                {g.semRegistro > 0 && (
                  <div className="text-xs text-foreground">
                    A OS foi encerrada com {g.semRegistro} rodada(s) sem registro. O filamento delas
                    não saiu do estoque.
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-pressed={selecionada === g.chave}
                  onClick={() => onVerUmaAUma(g.chave)}
                >
                  Ver uma a uma
                </Button>
                {podeRegistrar && registraveis > 0 && g.osId && (
                  <Button size="sm" className="h-11 md:h-9" onClick={() => setRegistrando(g)}>
                    Registrar rodadas
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
      {registrando && (
        <RegistrarRodadas
          key={registrando.chave}
          grupo={registrando}
          aoFechar={() => setRegistrando(null)}
        />
      )}
    </Card>
  );
}

function RegistrarRodadas({ grupo, aoFechar }: { grupo: GrupoDeRodadas; aoFechar: () => void }) {
  const qc = useQueryClient();
  const disponiveis = grupo.faltam + grupo.semRegistro;
  const [quantas, setQuantas] = useState("");
  const [minutos, setMinutos] = useState("");
  const [resultado, setResultado] = useState<"sucesso" | "falha">("sucesso");
  const [percentual, setPercentual] = useState("");
  const gravandoRef = useRef(false);
  const [gravando, setGravando] = useState(false);

  const n = numeroBr(quantas) || 0;
  const fracao = resultado === "falha" ? (numeroBr(percentual) || 0) / 100 : 1;
  const gramas = Math.round(n * grupo.gramasPorRodada * fracao * 10) / 10;

  async function registrarRodadas() {
    if (gravandoRef.current) return;
    const problema = problemaNoRegistro({ quantas, disponiveis, minutos, resultado, percentual });
    if (problema) return void toast.error(problema);
    gravandoRef.current = true;
    setGravando(true);
    try {
      const { data, error } = await (supabase as any).rpc("registrar_rodadas_3d", {
        p_os_id: grupo.osId,
        p_placa_id: grupo.placaId,
        p_quantas: n,
        p_resultado: resultado,
        p_minutos: minutos.trim() ? numeroBr(minutos) : null,
        p_percentual: resultado === "falha" ? numeroBr(percentual) : null,
      });
      if (error) throw error;
      toast.success(
        data.faltam > 0
          ? `${data.registradas} rodada(s) registrada(s). Faltam ${data.faltam}.`
          : "Todas as rodadas desta placa estão registradas.",
      );
      aoFechar();
      for (const chave of [
        "producao-3d-jobs-full",
        "producao-3d-jobs",
        "producao-3d-apontamentos",
      ]) {
        void qc.invalidateQueries({ queryKey: [chave] });
      }
    } catch (e) {
      toast.error(mensagemErro(e, "Não foi possível registrar as rodadas"));
    } finally {
      gravandoRef.current = false;
      setGravando(false);
    }
  }

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar rodadas da OS #{grupo.numero ?? "—"}</DialogTitle>
          <DialogDescription>
            Uma rodada é uma placa impressa. {disponiveis} para registrar.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="rodadas-quantas">Quantas rodadas</Label>
            <div className="flex gap-2">
              <Input
                id="rodadas-quantas"
                inputMode="numeric"
                value={quantas}
                onChange={(e) => setQuantas(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuantas(String(disponiveis))}
              >
                Todas
              </Button>
            </div>
          </div>
          <div role="group" aria-label="Como foi" className="flex gap-2">
            {(
              [
                ["sucesso", "Deu certo"],
                ["falha", "Falhou"],
              ] as const
            ).map(([valor, rotulo]) => (
              <Button
                key={valor}
                type="button"
                variant={resultado === valor ? "default" : "outline"}
                aria-pressed={resultado === valor}
                onClick={() => setResultado(valor)}
              >
                {rotulo}
              </Button>
            ))}
          </div>
          {resultado === "falha" && (
            <div className="space-y-1">
              <Label htmlFor="rodadas-percentual">Quanto do filamento foi gasto (%)</Label>
              <Input
                id="rodadas-percentual"
                inputMode="decimal"
                value={percentual}
                onChange={(e) => setPercentual(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Se a OS estiver aberta, a rodada volta para a fila e se imprime de novo.
              </p>
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="rodadas-minutos">Tempo de cada rodada, em minutos (se souber)</Label>
            <Input
              id="rodadas-minutos"
              inputMode="decimal"
              placeholder={
                grupo.minutosPorRodada > 0 ? `Previsto: ${grupo.minutosPorRodada}` : undefined
              }
              value={minutos}
              onChange={(e) => setMinutos(e.target.value)}
            />
          </div>
          {gramas > 0 && (
            <p className="text-sm">
              Vai sair do estoque: {gramas.toLocaleString("pt-BR")} g de filamento, pelo previsto.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button onClick={registrarRodadas} disabled={gravando}>
            {gravando ? "Registrando…" : "Registrar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
