import { Link, createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { currency, formatDateTime } from "@/lib/module-data";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { mensagemErro } from "@/lib/erros";

import { DicaIcone } from "@/components/bex/Dica";
import { dicaTela } from "@/lib/dicas";
import {
  GastoDaManutencaoDialog,
  type ManutencaoComGasto,
} from "@/components/maquinas/gasto-da-manutencao-dialog";
import {
  paraCampoDeHora,
  problemaDoHorario,
  type RespostaDaManutencao,
} from "@/domain/maquinas/manutencao";

export const Route = createFileRoute("/_authenticated/manutencao")({
  head: () => ({ meta: [{ title: "Manutenção — BEX PRINT OS" }] }),
  component: ManutPage,
});

const statusVar: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  agendada: "secondary",
  em_andamento: "default",
  concluida: "outline",
  cancelada: "destructive",
};

/**
 * Colunas que a tela lê de `manutencoes`.
 *
 * A primeira versão desta tela foi escrita para uma tabela que não existia mais (42703), e a lista
 * nunca carregou. O texto do select e o order o TypeScript não confere: quem confere é
 * tests/manutencao-colunas-reais.test.ts.
 *
 * Só se LÊ a tabela daqui. Gravar é pelas funções `manutencao_*` (migração 20261222171000), que mexem
 * na manutenção, no bloqueio da agenda e na conta a pagar juntos, numa transação só.
 */
const COLUNAS_DA_LISTA =
  "id, maquina_id, tipo, titulo, status, inicio_previsto, fim_previsto, data_conclusao, custo_previsto, custo_real, conta_pagar_id, maquinas!manutencoes_maquina_id_fkey(nome)";

type Formulario = {
  id: string | null;
  maquinaId: string;
  tipo: string;
  titulo: string;
  inicio: string;
  fim: string;
  custoPrevisto: string;
};

function formularioVazio(): Formulario {
  const inicio = new Date();
  inicio.setMinutes(0, 0, 0);
  inicio.setHours(inicio.getHours() + 1);
  const fim = new Date(inicio.getTime() + 2 * 3600_000);
  return {
    id: null,
    maquinaId: "",
    tipo: "preventiva",
    titulo: "",
    inicio: paraCampoDeHora(inicio),
    fim: paraCampoDeHora(fim),
    custoPrevisto: "",
  };
}

function ManutPage() {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  // A mesma chave que as funções do banco cobram. Quem não tem continua vendo a lista.
  const podeGerir = hasPermission("manutencao.manage");
  const [form, setForm] = useState<Formulario>(formularioVazio);
  const [conflito, setConflito] = useState<Extract<RespostaDaManutencao, { gravado: false }> | null>(null);
  const [gasto, setGasto] = useState<ManutencaoComGasto | null>(null);
  const [cancelando, setCancelando] = useState<{ id: string; titulo: string } | null>(null);

  const maquinas = useQuery({
    queryKey: ["manutencao-maquinas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("maquinas")
        .select("id, nome, ativa")
        .order("nome");
      if (error) throw error;
      return data ?? [];
    },
  });

  const lista = useQuery({
    queryKey: ["manutencoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("manutencoes")
        .select(COLUNAS_DA_LISTA)
        .order("inicio_previsto", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const manutencoes = lista.data ?? [];

  function recarregar() {
    for (const chave of ["manutencoes", "maquinas-agenda", "conflitos-agenda", "contas-pagar", "vw-fluxo-caixa"]) {
      qc.invalidateQueries({ queryKey: [chave] });
    }
  }

  const salvar = useMutation({
    mutationFn: async (remarcar: boolean) => {
      const problema = problemaDoHorario(form.inicio, form.fim);
      if (problema) throw new Error(problema);
      const { data, error } = await supabase.rpc("manutencao_salvar", {
        // O gerador de tipos não marca argumento que aceita nulo: nulo aqui é "criar".
        p_id: form.id as string,
        p_maquina_id: form.maquinaId,
        p_tipo: form.tipo,
        p_titulo: form.titulo.trim(),
        p_inicio: new Date(form.inicio).toISOString(),
        p_fim: new Date(form.fim).toISOString(),
        p_custo_previsto: Number(form.custoPrevisto) || 0,
        p_remarcar: remarcar,
      });
      if (error) throw error;
      return data as unknown as RespostaDaManutencao;
    },
    onSuccess: (r) => {
      if (!r.gravado) {
        setConflito(r);
        return;
      }
      toast.success(
        "Manutenção salva. A máquina está bloqueada nesse horário." +
          (r.movidas.length > 0
            ? ` Reservas remarcadas: ${r.movidas.map((m) => `${m.titulo} para ${formatDateTime(m.depois)}`).join("; ")}.`
            : ""),
        r.movidas.length > 0 ? { duration: 15000 } : undefined,
      );
      setConflito(null);
      setForm(formularioVazio());
      recarregar();
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  const mudar = useMutation({
    mutationFn: async ({ id, acao }: { id: string; acao: "manutencao_iniciar" | "manutencao_cancelar" }) => {
      const { error } = await supabase.rpc(acao, { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => {
      setCancelando(null);
      recarregar();
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  const mudarCampo = (campo: Partial<Formulario>) => setForm((f) => ({ ...f, ...campo }));

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Manutenção</h1>
          <DicaIcone texto={dicaTela("/manutencao")} rotulo="Manutenção" lado="bottom" className="h-5 w-5" />
        </div>
        <p className="text-muted-foreground">Manutenções preventivas e corretivas de máquinas</p>
      </div>
      {podeGerir && (
        <Card>
          <CardHeader>
            <CardTitle>{form.id ? "Mudar manutenção" : "Nova manutenção"}</CardTitle>
            <p className="text-sm text-muted-foreground">
              Nesse horário a máquina fica bloqueada na agenda e não recebe trabalho novo.
            </p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label htmlFor="man-maquina" className="text-xs">Máquina *</Label>
              <Select
                value={form.maquinaId}
                onValueChange={(v) => mudarCampo({ maquinaId: v })}
                disabled={maquinas.isError || form.id !== null}
              >
                <SelectTrigger id="man-maquina">
                  <SelectValue placeholder={maquinas.isPending ? "Carregando máquinas..." : "Escolha a máquina"} />
                </SelectTrigger>
                <SelectContent>
                  {(maquinas.data ?? []).map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nome}
                      {m.ativa === false ? " (inativa)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="man-tipo" className="text-xs">Tipo</Label>
              <Select value={form.tipo} onValueChange={(v) => mudarCampo({ tipo: v })}>
                <SelectTrigger id="man-tipo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preventiva">Preventiva</SelectItem>
                  <SelectItem value="corretiva">Corretiva</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="man-titulo" className="text-xs">O que fazer *</Label>
              <Input
                id="man-titulo"
                placeholder="Troca do bico, limpeza de cabeça…"
                value={form.titulo}
                onChange={(e) => mudarCampo({ titulo: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="man-inicio" className="text-xs">Início *</Label>
              <Input
                id="man-inicio"
                type="datetime-local"
                value={form.inicio}
                onChange={(e) => mudarCampo({ inicio: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="man-fim" className="text-xs">Fim *</Label>
              <Input
                id="man-fim"
                type="datetime-local"
                value={form.fim}
                onChange={(e) => mudarCampo({ fim: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="man-custo" className="text-xs">Custo previsto (R$)</Label>
              <Input
                id="man-custo"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={form.custoPrevisto}
                onChange={(e) => mudarCampo({ custoPrevisto: e.target.value })}
              />
            </div>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
              <Button
                onClick={() => salvar.mutate(false)}
                disabled={!form.maquinaId || !form.titulo.trim() || salvar.isPending}
              >
                {form.id ? "Salvar mudança" : "Registrar manutenção"}
              </Button>
              {form.id && (
                <Button variant="outline" disabled={salvar.isPending} onClick={() => setForm(formularioVazio())}>
                  Desistir da mudança
                </Button>
              )}
            </div>
            {maquinas.isError && (
              <p role="alert" className="text-sm text-destructive sm:col-span-2 lg:col-span-3">
                Não foi possível carregar as máquinas: {mensagemErro(maquinas.error)}
              </p>
            )}
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Manutenções</CardTitle>
        </CardHeader>
        <CardContent>
          {lista.isError ? (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Não foi possível carregar as manutenções</AlertTitle>
              <AlertDescription className="space-y-3">
                <p>{mensagemErro(lista.error)}</p>
                <p>Isto é uma falha de consulta, não uma lista vazia.</p>
                <Button variant="outline" size="sm" disabled={lista.isFetching} onClick={() => void lista.refetch()}>
                  {lista.isFetching ? "Tentando..." : "Tentar de novo"}
                </Button>
              </AlertDescription>
            </Alert>
          ) : lista.isPending ? (
            <p className="text-sm text-muted-foreground">Carregando manutenções...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Máquina</TableHead>
                  <TableHead>O que fazer</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Horário</TableHead>
                  <TableHead>Custo</TableHead>
                  <TableHead>Status</TableHead>
                  {podeGerir && <TableHead>Ações</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {manutencoes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={podeGerir ? 7 : 6} className="h-24 text-center text-muted-foreground">
                      Nenhuma manutenção registrada
                    </TableCell>
                  </TableRow>
                )}
                {manutencoes.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.maquinas?.nome ?? "—"}</TableCell>
                    <TableCell>{m.titulo}</TableCell>
                    <TableCell className="capitalize">{m.tipo}</TableCell>
                    <TableCell>
                      {formatDateTime(m.inicio_previsto)}
                      <div className="text-xs text-muted-foreground">até {formatDateTime(m.fim_previsto)}</div>
                    </TableCell>
                    {/* Zero é "ninguém informou", não "de graça". */}
                    <TableCell>
                      {Number(m.custo_real) > 0
                        ? currency(m.custo_real)
                        : Number(m.custo_previsto) > 0
                          ? `${currency(m.custo_previsto)} (previsto)`
                          : "—"}
                      {m.conta_pagar_id && (
                        <div className="text-xs text-muted-foreground">Conta a pagar criada</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVar[m.status] ?? "outline"}>{m.status.replace(/_/g, " ")}</Badge>
                    </TableCell>
                    {podeGerir && (
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          {m.status === "agendada" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={mudar.isPending}
                              onClick={() => mudar.mutate({ id: m.id, acao: "manutencao_iniciar" })}
                            >
                              Iniciar
                            </Button>
                          )}
                          {(m.status === "agendada" || m.status === "em_andamento") && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => setGasto({ id: m.id, titulo: m.titulo, concluida: false })}
                              >
                                Concluir
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setForm({
                                    id: m.id,
                                    maquinaId: m.maquina_id,
                                    tipo: m.tipo,
                                    titulo: m.titulo,
                                    inicio: m.inicio_previsto ? paraCampoDeHora(new Date(m.inicio_previsto)) : "",
                                    fim: m.fim_previsto ? paraCampoDeHora(new Date(m.fim_previsto)) : "",
                                    custoPrevisto: Number(m.custo_previsto) > 0 ? String(m.custo_previsto) : "",
                                  });
                                  window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                              >
                                Mudar horário
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setCancelando({ id: m.id, titulo: m.titulo })}
                              >
                                Cancelar
                              </Button>
                            </>
                          )}
                          {m.status === "concluida" && !m.conta_pagar_id && Number(m.custo_real) === 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setGasto({ id: m.id, titulo: m.titulo, concluida: true })}
                            >
                              Lançar gasto
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={conflito !== null} onOpenChange={(aberto) => !aberto && !salvar.isPending && setConflito(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>A máquina já tem reserva nesse horário</DialogTitle>
            <DialogDescription>Nada foi salvo ainda.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 text-sm">
            {(conflito?.conflitos ?? []).map((c) => (
              <li key={`${c.titulo}-${c.inicio}`} className="rounded border p-2">
                <div className="font-medium">{c.titulo}</div>
                <div className="text-xs text-muted-foreground">
                  {formatDateTime(c.inicio)} até {formatDateTime(c.fim)}
                  {!c.pode_mover && " · não dá para mover por aqui"}
                </div>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            {conflito?.pode_remarcar
              ? "Você pode passar essas reservas para o próximo horário livre depois da manutenção. Confira depois se alguma passou do prazo de entrega."
              : "Há trabalho rodando ou outro bloqueio nesse horário. Resolva na agenda de máquinas ou escolha outro horário."}
          </p>
          <DialogFooter>
            <Button variant="outline" disabled={salvar.isPending} onClick={() => setConflito(null)}>
              Escolher outro horário
            </Button>
            {conflito?.pode_remarcar ? (
              <Button disabled={salvar.isPending} onClick={() => salvar.mutate(true)}>
                Remarcar e salvar
              </Button>
            ) : (
              <Button asChild>
                <Link to="/maquinas-agenda">Abrir a agenda</Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelando !== null} onOpenChange={(aberto) => !aberto && !mudar.isPending && setCancelando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar esta manutenção?</DialogTitle>
            <DialogDescription>{cancelando?.titulo}. A máquina volta a ficar livre nesse horário.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={mudar.isPending} onClick={() => setCancelando(null)}>
              Voltar
            </Button>
            <Button
              variant="destructive"
              disabled={mudar.isPending}
              onClick={() => cancelando && mudar.mutate({ id: cancelando.id, acao: "manutencao_cancelar" })}
            >
              Cancelar manutenção
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {gasto && (
        <GastoDaManutencaoDialog manutencao={gasto} onFechar={() => setGasto(null)} onSalvo={recarregar} />
      )}
    </div>
  );
}
