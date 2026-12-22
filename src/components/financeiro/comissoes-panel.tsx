import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { BadgePercent, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dica } from "@/components/bex/Dica";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/module-data";
import { hojeBr } from "@/lib/hoje-br";
import { brl } from "@/domain/parceiros/preco";
import { Carregando } from "@/components/bex/Carregando";

/**
 * Comissões de venda — o que a gráfica deve a quem trouxe cada trabalho.
 *
 * Cada linha nasce sozinha quando a OS é paga (gatilho no banco), com a base
 * e o % daquela hora. No fechamento o financeiro escolhe as linhas e gera a
 * conta a pagar, uma por pessoa. A comissão vira paga quando essa conta é paga
 * em Caixa e contas a pagar, que é quem lança a saída: não existe comissão paga
 * sem saída no caixa. Nada é criado à mão: comissão que não veio de OS paga não
 * existe.
 */

type Linha = {
  id: string; usuario_id: string; usuario_nome: string; os_numero: number | null; os_titulo: string | null;
  cliente: string | null; base: number; pct: number; valor: number; status: string;
  quando: string; pago_em: string | null; conta_pagar_id: string | null; conta_vencimento: string | null;
};

const STATUS: Record<string, { rotulo: string; classe: string }> = {
  a_pagar: { rotulo: "a pagar", classe: "border-[color:var(--bex-amber)]/50 text-[color:var(--bex-amber)]" },
  paga: { rotulo: "paga", classe: "border-[color:var(--bex-lime)]/50 text-[color:var(--bex-lime)]" },
  cancelada: { rotulo: "cancelada", classe: "text-muted-foreground" },
};

export function ComissoesPanel() {
  const { hasRole, hasPermission } = useAuth();
  const [vencimento, setVencimento] = useState(hojeBr());
  const qc = useQueryClient();
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());

  const podeVer = hasRole("admin") || hasRole("gestor") || hasPermission("financeiro.read");
  // As chaves que o banco cobra para lançar conta a pagar.
  const podePagar =
    hasRole("admin") || (hasPermission("financeiro.read") && hasPermission("pagamentos.create"));

  const { data: linhas = [], isLoading } = useQuery({
    queryKey: ["comissoes-painel"],
    enabled: podeVer,
    queryFn: async (): Promise<Linha[]> => {
      const { data, error } = await (supabase.rpc as any)("comissoes_painel");
      if (error) throw error;
      return (data ?? []) as Linha[];
    },
  });

  const aPagar = useMemo(() => linhas.filter((l) => l.status === "a_pagar"), [linhas]);
  const totalAPagar = aPagar.reduce((s, l) => s + Number(l.valor), 0);
  const semConta = useMemo(() => aPagar.filter((l) => !l.conta_pagar_id), [aPagar]);
  const totalMarcado = semConta.filter((l) => marcadas.has(l.id)).reduce((s, l) => s + Number(l.valor), 0);

  const pagar = useMutation({
    mutationFn: async (ids: string[]) => {
      const { data, error } = await (supabase.rpc as any)("comissoes_gerar_contas", {
        p_ids: ids,
        p_vencimento: vencimento,
      });
      if (error) throw error;
      return data as { contas: number; comissoes: number; total: number };
    },
    onSuccess: (r) => {
      toast.success(
        `${r.contas === 1 ? "Conta a pagar criada" : `${r.contas} contas a pagar criadas, uma por pessoa`}: ${brl(Number(r.total))}. Pague em Caixa e contas a pagar.`,
      );
      setMarcadas(new Set());
      qc.invalidateQueries({ queryKey: ["comissoes-painel"] });
      qc.invalidateQueries({ queryKey: ["pendencias-do-sistema"] });
      qc.invalidateQueries({ queryKey: ["contas-pagar"] });
      qc.invalidateQueries({ queryKey: ["vw-fluxo-caixa"] });
    },
    onError: (e) => toast.error(mensagemErro(e)),
  });

  if (!podeVer) return null;

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <BadgePercent className="h-4 w-4 text-muted-foreground" />
              Comissões de venda
              {aPagar.length > 0 && (
                <Badge variant="outline" className="border-[color:var(--bex-amber)]/50 text-[color:var(--bex-amber)]">
                  {aPagar.length} a pagar · {brl(totalAPagar)}
                </Badge>
              )}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Geradas sozinhas quando a OS é paga, sobre o bruto da OS. O % é o de quem trouxe a venda.
            </p>
          </div>
          {podePagar && marcadas.size > 0 && (
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-xs text-muted-foreground">
                Vencimento
                <Input
                  type="date"
                  className="h-9 w-40"
                  value={vencimento}
                  onChange={(e) => setVencimento(e.target.value)}
                />
              </label>
              <Dica texto="Cria uma conta a pagar por pessoa com as comissões escolhidas. Quando a conta for paga em Caixa e contas a pagar, as comissões viram pagas sozinhas e a saída entra no caixa uma vez só.">
                <Button size="sm" disabled={pagar.isPending || !vencimento} onClick={() => pagar.mutate([...marcadas])}>
                  <ReceiptText className="mr-1 h-4 w-4" />
                  Gerar conta a pagar · {brl(totalMarcado)}
                </Button>
              </Dica>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <Carregando />
        ) : linhas.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            Nenhuma comissão ainda. Ela aparece aqui quando uma OS trazida por alguém com comissão configurada for paga.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {podePagar && <TableHead className="w-8" />}
                  <TableHead>Quem trouxe</TableHead>
                  <TableHead>OS</TableHead>
                  <TableHead className="text-right">Bruto</TableHead>
                  <TableHead className="text-right">%</TableHead>
                  <TableHead className="text-right">Comissão</TableHead>
                  <TableHead>Situação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((l) => {
                  const st = STATUS[l.status] ?? STATUS.cancelada;
                  return (
                    <TableRow key={l.id}>
                      {podePagar && (
                        <TableCell>
                          {l.status === "a_pagar" && !l.conta_pagar_id && (
                            <input
                              type="checkbox"
                              aria-label="Selecionar comissão"
                              checked={marcadas.has(l.id)}
                              onChange={(e) => {
                                const n = new Set(marcadas);
                                e.target.checked ? n.add(l.id) : n.delete(l.id);
                                setMarcadas(n);
                              }}
                            />
                          )}
                        </TableCell>
                      )}
                      <TableCell className="font-medium">{l.usuario_nome}</TableCell>
                      <TableCell>
                        <div className="text-sm">#{l.os_numero ?? "—"} {l.os_titulo ?? ""}</div>
                        <div className="text-xs text-muted-foreground">
                          {l.cliente ?? "—"} · {new Date(l.quando).toLocaleDateString("pt-BR")}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">{brl(Number(l.base))}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums">{Number(l.pct)}%</TableCell>
                      <TableCell className="text-right font-mono tabular-nums font-semibold">{brl(Number(l.valor))}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={st.classe}>{st.rotulo}</Badge>
                        {l.status === "a_pagar" && l.conta_pagar_id && (
                          <Link to="/fluxo-caixa" className="block text-xs text-muted-foreground underline">
                            conta a pagar{l.conta_vencimento ? `, vence ${formatDate(l.conta_vencimento)}` : ""}
                          </Link>
                        )}
                        {l.pago_em && (
                          <div className="text-xs text-muted-foreground">{new Date(l.pago_em).toLocaleDateString("pt-BR")}</div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
