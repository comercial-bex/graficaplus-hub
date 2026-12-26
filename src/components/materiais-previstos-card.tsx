import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { erroDeGravacao } from "@/lib/gravacao";
import { mensagemErro } from "@/lib/erros";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Package, PackageCheck, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { consumoPorMaterial, faltaDeVerdade } from "@/domain/os/materiais-da-os";

/** Brinde do catálogo: não é material do estoque, compra-se para esta OS. */
type Brinde = {
  os_item_id: string;
  descricao: string;
  unidade: string;
  necessario: number;
  pedido: number;
  recebido: number;
  faltante: number;
  fornecedor: string | null;
};

type Falta = {
  material_id: string;
  material: string;
  unidade: string;
  necessario: number;
  disponivel: number;
  faltante: number;
};

const n2 = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/**
 * Materiais da OS: o que a ficha técnica pede, o que já está reservado, o que já
 * saiu do estoque e o que falta comprar.
 *
 * A falta precisa aparecer ANTES de separar — descobrir que acabou a lona na hora
 * de imprimir é tarde para comprar. Por isso o card mostra necessário × disponível
 * mesmo antes de qualquer reserva.
 *
 * "Obrigatório" (22/12/2026) é marcado à mão, material por material: sem saldo dele, a OS não entra em produção
 * (`os_bloqueios_para`). Ninguém marca sozinho, então nenhuma OS aberta passa a travar sem alguém ter pedido.
 *
 * Em OS `encerrada` (concluída, faturada ou cancelada) o card só conta o que houve: sem reservar e sem avisos de
 * compra, que comparam com o saldo de hoje. "Baixar estoque", no topo da OS, continua valendo.
 */
export function MateriaisPrevistosCard({ osId, encerrada = false }: { osId: string; encerrada?: boolean }) {
  const qc = useQueryClient();
  const { hasPermission, hasAnyRole } = useAuth();
  // Os mesmos papéis da regra de escrita de os_materiais_obrigatorios.
  const podeMarcar = !encerrada && hasAnyRole(["admin", "gestor", "estoque", "operador"]);
  const podeReservar = hasPermission("estoque.reserve");
  const podeComprar = hasPermission("compras.create");

  const { data, isLoading } = useQuery({
    queryKey: ["os-materiais", osId],
    queryFn: async () => {
      const [faltaRes, movRes, resRes, obrRes, brindesRes] = await Promise.all([
        (supabase.rpc as any)("materiais_faltantes_os", { p_os_id: osId }),
        // Coluna `quantidade` — a versão anterior pedia `quantidade_prevista`, que
        // não existe, e o PostgREST derruba a consulta inteira: o card nunca
        // mostrou nada e não havia erro na tela.
        (supabase as any)
          .from("movimentacoes_estoque")
          .select("material_id, quantidade, tipo, origem")
          .eq("os_id", osId),
        (supabase as any)
          .from("estoque_reservas")
          .select("material_id, quantidade, quantidade_baixada, status")
          .eq("os_id", osId),
        supabase.from("os_materiais_obrigatorios").select("material_id").eq("os_id", osId),
        (supabase.rpc as any)("brindes_da_os", { p_os_id: osId }),
      ]);

      const porMaterial = consumoPorMaterial(movRes.data ?? [], resRes.data ?? []);
      const faltas = ((faltaRes.data ?? []) as Falta[]).map((f) => ({
        ...f,
        faltante: faltaDeVerdade(f, porMaterial.get(f.material_id)),
      }));
      const obrigatorios = new Set((obrRes.data ?? []).map((o) => o.material_id));
      const brindes = (brindesRes.data ?? []) as Brinde[];
      return { faltas, porMaterial, obrigatorios, brindes };
    },
  });

  const marcar = useMutation({
    mutationFn: async ({ falta, obrigatorio }: { falta: Falta; obrigatorio: boolean }) => {
      const resposta = obrigatorio
        ? await supabase
            .from("os_materiais_obrigatorios")
            .upsert(
              { os_id: osId, material_id: falta.material_id, quantidade: Number(falta.necessario) },
              { onConflict: "os_id,material_id" },
            )
            .select("id")
        : await supabase
            .from("os_materiais_obrigatorios")
            .delete()
            .eq("os_id", osId)
            .eq("material_id", falta.material_id)
            .select("id");
      const error = erroDeGravacao(resposta);
      if (error) throw error;
    },
    onSuccess: (_r, { falta, obrigatorio }) => {
      if (!obrigatorio) toast.success(`${falta.material} deixou de ser obrigatório nesta OS`);
      else if (Number(falta.faltante) > 0)
        toast.warning(`${falta.material} está em falta: esta OS não entra em produção até ele chegar.`);
      else toast.success(`${falta.material} é obrigatório: sem ele, esta OS não entra em produção`);
      qc.invalidateQueries({ queryKey: ["os-materiais", osId] });
    },
    onError: (e) => toast.error(mensagemErro(e, "Não foi possível marcar o material.")),
  });

  const reservar = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase.rpc as any)("reservar_materiais_os", {
        p_os_id: osId,
      });
      if (error) throw error;
      return data as { status: string; faltantes: { faltante: number }[] };
    },
    onSuccess: (r) => {
      if (r.status === "parcial") {
        toast.warning(
          `Reserva parcial: ${r.faltantes.length} material sem saldo suficiente. Compre o que falta antes de produzir.`,
        );
      } else {
        toast.success("Material reservado para esta OS");
      }
      qc.invalidateQueries({ queryKey: ["os-materiais", osId] });
      qc.invalidateQueries({ queryKey: ["os", osId] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao reservar"),
  });

  const comprar = useMutation({
    mutationFn: async () => {
      // Um rascunho por fornecedor, numa transação só; o que já está pedido para esta OS não se repete.
      const { data, error } = await (supabase.rpc as any)("comprar_falta_da_os", { p_os_id: osId });
      if (error) throw error;
      return (data as { pedidos: { numero: number; fornecedor: string }[] }).pedidos;
    },
    onSuccess: (pedidos) => {
      const quais = pedidos.map((p) => `#${p.numero} (${p.fornecedor})`).join(", ");
      toast.success(
        pedidos.length === 1
          ? `Rascunho de compra ${quais} criado. Confira em Compras.`
          : `${pedidos.length} rascunhos de compra criados, um por fornecedor: ${quais}. Confira em Compras.`,
      );
      qc.invalidateQueries({ queryKey: ["pedidos-compra"] });
      qc.invalidateQueries({ queryKey: ["os-materiais", osId] });
    },
    onError: (e: unknown) => toast.error(mensagemErro(e, "Falha ao criar pedido")),
  });

  const faltas = data?.faltas ?? [];
  const brindes = data?.brindes ?? [];
  if (isLoading || faltas.length + brindes.length === 0) return null;

  const semSaldo = faltas.filter((f) => Number(f.faltante) > 0);
  const semPedido = brindes.filter((b) => Number(b.faltante) > 0);
  const falta = [
    ...semSaldo.map((f) => `${f.material} (${n2(Number(f.faltante))} ${f.unidade})`),
    ...semPedido.map((b) => `${b.descricao} (${n2(Number(b.faltante))} ${b.unidade})`),
  ];
  const jaReservado = [...(data?.porMaterial.values() ?? [])].some((c) => c.reservado > 0 || c.consumido > 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Package className="h-4 w-4 text-[color:var(--bex-cyan)]" />
            Materiais da OS
          </CardTitle>
          {!encerrada && podeReservar && faltas.length > 0 && !jaReservado && (
            <Button size="sm" variant="outline" disabled={reservar.isPending} onClick={() => reservar.mutate()}>
              <PackageCheck className="h-4 w-4 mr-1" />
              {reservar.isPending ? "Reservando…" : "Reservar estoque"}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        {!encerrada && falta.length > 0 && (
          <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm flex gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              {falta.length === 1 ? "Falta comprar para esta OS:" : `Faltam ${falta.length} itens para esta OS:`}{" "}
              {falta.join(" · ")}.
              {semSaldo.length > 0 &&
                " Compre antes de produzir — a baixa não vai conseguir tirar o que não existe."}
              {podeComprar && (
                <div className="mt-2">
                  <Button size="sm" variant="outline" disabled={comprar.isPending} onClick={() => comprar.mutate()}>
                    <ShoppingCart className="h-4 w-4 mr-1" />
                    {comprar.isPending ? "Criando…" : "Comprar o que falta"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {faltas.map((f) => {
          const c = data?.porMaterial.get(f.material_id);
          const falta = Number(f.faltante);
          return (
            <div
              key={f.material_id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 bg-card/40 px-3 py-2 text-sm"
            >
              <span className="font-medium">{f.material}</span>
              <span className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                <span>precisa {n2(Number(f.necessario))} {f.unidade}</span>
                {c && c.reservado > 0 && <span>reservado {n2(c.reservado)}</span>}
                {c && c.consumido > 0 && <span>baixado {n2(c.consumido)}</span>}
                {encerrada ? null : falta > 0 ? (
                  <Badge variant="destructive" className="font-normal">
                    falta {n2(falta)}
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="font-normal">
                    {c && c.consumido > 0 ? "já saiu" : c && c.reservado > 0 ? "separado" : "em estoque"}
                  </Badge>
                )}
                {podeMarcar ? (
                  <span className="flex items-center gap-1.5 font-sans">
                    <Checkbox
                      id={`obrigatorio-${f.material_id}`}
                      checked={data?.obrigatorios.has(f.material_id) ?? false}
                      disabled={marcar.isPending}
                      onCheckedChange={(v) => marcar.mutate({ falta: f, obrigatorio: v === true })}
                    />
                    <label htmlFor={`obrigatorio-${f.material_id}`}>obrigatório</label>
                  </span>
                ) : (
                  data?.obrigatorios.has(f.material_id) && (
                    <Badge variant="outline" className="font-normal">
                      obrigatório
                    </Badge>
                  )
                )}
              </span>
            </div>
          );
        })}
        {podeMarcar && (
          <p className="text-xs text-muted-foreground">
            Marque como obrigatório o material sem o qual a OS não pode entrar em produção.
          </p>
        )}

        {brindes.map((b) => {
          const chegou = Number(b.recebido);
          const aCaminho = Number(b.pedido) - chegou;
          return (
            <div
              key={b.os_item_id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 bg-card/40 px-3 py-2 text-sm"
            >
              <span>
                <span className="font-medium">{b.descricao}</span>
                <span className="block text-xs text-muted-foreground">
                  Brinde do catálogo{b.fornecedor ? ` · ${b.fornecedor}` : ""}
                </span>
              </span>
              <span className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                <span>precisa {n2(Number(b.necessario))} {b.unidade}</span>
                {aCaminho > 0 && <span>em pedido {n2(aCaminho)}</span>}
                {chegou > 0 && <span>chegou {n2(chegou)}</span>}
                {!encerrada && Number(b.faltante) > 0 && (
                  <Badge variant="destructive" className="font-normal">
                    falta pedir {n2(Number(b.faltante))}
                  </Badge>
                )}
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
