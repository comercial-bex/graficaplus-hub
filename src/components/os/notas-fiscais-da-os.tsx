import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { hojeBr } from "@/lib/hoje-br";
import { nomeSeguro } from "@/domain/portal/envio-de-arquivo";
import { Carregando } from "@/components/bex/Carregando";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Nota = {
  id: string;
  tipo: string;
  numero: string;
  serie: string | null;
  emitida_em: string;
  valor: number;
  arquivo_caminho: string | null;
  cancelada_em: string | null;
  motivo_cancelamento: string | null;
};
const TIPO: Record<string, string> = { nfe: "NF-e (produto)", nfse: "NFS-e (serviço)", nfce: "NFC-e (consumidor)" };
const TAMANHO_MAXIMO = 10 * 1024 * 1024;
const brl = (n: number) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR");

/** A nota emitida fora do sistema, guardada na OS (23/12/2026). O sistema não emite nota e não envia nada ao cliente. */
export function NotasFiscaisDaOs({ osId, valorDaOs }: { osId: string; valorDaOs: number }) {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const podeGuardar = hasPermission("pagamentos.create") && hasPermission("financeiro.read");
  const [aberto, setAberto] = useState(false);
  const [cancelando, setCancelando] = useState<Nota | null>(null);
  const [motivo, setMotivo] = useState("");
  const { data: notas = [], error, isLoading } = useQuery({
    queryKey: ["notas-fiscais-os", osId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("os_notas_fiscais")
        .select("id, tipo, numero, serie, emitida_em, valor, arquivo_caminho, cancelada_em, motivo_cancelamento")
        .eq("os_id", osId)
        .order("emitida_em", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Nota[];
    },
  });
  const recarregar = () => void qc.invalidateQueries({ queryKey: ["notas-fiscais-os", osId] });

  async function abrirArquivo(caminho: string) {
    const { data, error } = await supabase.storage.from("comprovantes").createSignedUrl(caminho, 300);
    if (error || !data) return toast.error(mensagemErro(error, "Não consegui abrir o arquivo da nota."));
    window.open(data.signedUrl, "_blank", "noopener");
  }

  const cancelar = useMutation({
    mutationFn: async () => {
      const { error } = await (supabase.rpc as any)("cancelar_nota_fiscal_da_os", { p_nota_id: cancelando!.id, p_motivo: motivo });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Nota marcada como cancelada.");
      setCancelando(null);
      setMotivo("");
      recarregar();
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-base">Nota fiscal</CardTitle>
        {podeGuardar && (
          <Button size="sm" variant="outline" onClick={() => setAberto(true)}>
            <Plus className="mr-1 h-4 w-4" /> Guardar nota
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {error ? (
          <p role="alert" className="text-sm text-destructive">Não consegui ler as notas: {mensagemErro(error)}</p>
        ) : isLoading ? (
          <Carregando />
        ) : notas.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma nota guardada. A nota é emitida fora do sistema; aqui ficam o número e o arquivo.</p>
        ) : (
          <ul className="divide-y divide-border">
            {notas.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className={n.cancelada_em ? "line-through" : "font-medium"}>
                    {TIPO[n.tipo] ?? n.tipo} nº {n.numero}
                    {n.serie ? `, série ${n.serie}` : ""}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {dia(n.emitida_em)} · {brl(n.valor)}
                    {n.cancelada_em ? ` · cancelada: ${n.motivo_cancelamento}` : ""}
                  </span>
                </span>
                <span className="flex gap-2">
                  {n.arquivo_caminho && (
                    <Button size="sm" variant="ghost" onClick={() => void abrirArquivo(n.arquivo_caminho!)}>
                      <FileText className="mr-1 h-4 w-4" /> Abrir
                    </Button>
                  )}
                  {podeGuardar && !n.cancelada_em && (
                    <Button size="sm" variant="ghost" onClick={() => setCancelando(n)}>
                      Marcar cancelada
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {aberto && <GuardarNota osId={osId} valorDaOs={valorDaOs} onFechar={() => setAberto(false)} onGuardada={recarregar} />}
      <Dialog open={!!cancelando} onOpenChange={(o) => !o && setCancelando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Marcar a nota como cancelada</DialogTitle>
            <DialogDescription>
              Só muda o registro aqui. O cancelamento de verdade é feito onde a nota foi emitida.
            </DialogDescription>
          </DialogHeader>
          <Label htmlFor="motivo-nota">Motivo *</Label>
          <Input id="motivo-nota" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          <DialogFooter>
            <Button disabled={!motivo.trim() || cancelar.isPending} onClick={() => cancelar.mutate()}>
              Marcar cancelada
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function GuardarNota({
  osId,
  valorDaOs,
  onFechar,
  onGuardada,
}: {
  osId: string;
  valorDaOs: number;
  onFechar: () => void;
  onGuardada: () => void;
}) {
  const [f, setF] = useState({
    tipo: "nfe",
    numero: "",
    serie: "",
    chave: "",
    emitida_em: hojeBr(),
    valor: valorDaOs > 0 ? valorDaOs.toFixed(2) : "",
  });
  const [arquivo, setArquivo] = useState<File | null>(null);
  // O arquivo já enviado não sobe de novo se o banco recusar os dados e a pessoa corrigir.
  const enviado = useRef<{ arquivo: File; caminho: string } | null>(null);
  const guardar = useMutation({
    mutationFn: async () => {
      let caminho: string | null = null;
      if (arquivo) {
        if (arquivo.size > TAMANHO_MAXIMO) throw new Error("O arquivo passa de 10 MB.");
        if (enviado.current?.arquivo !== arquivo) {
          const novo = `notas-fiscais/${osId}/${Date.now()}-${nomeSeguro(arquivo.name)}`;
          const { error } = await supabase.storage.from("comprovantes").upload(novo, arquivo);
          if (error) throw error;
          enviado.current = { arquivo, caminho: novo };
        }
        caminho = enviado.current.caminho;
      }
      const { error } = await (supabase.rpc as any)("registrar_nota_fiscal_da_os", {
        p_os_id: osId,
        p_tipo: f.tipo,
        p_numero: f.numero,
        p_emitida_em: f.emitida_em,
        p_valor: Number(f.valor),
        p_serie: f.serie || null,
        p_chave: f.chave || null,
        p_arquivo: caminho,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Nota guardada na OS.");
      onGuardada();
      onFechar();
    },
    onError: (e: Error) => toast.error(mensagemErro(e)),
  });
  const campo = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Dialog open onOpenChange={(o) => !o && !guardar.isPending && onFechar()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Guardar nota fiscal</DialogTitle>
          <DialogDescription>Para a nota que já foi emitida. Nada é emitido nem enviado ao cliente.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="nf-tipo">Tipo</Label>
            <Select value={f.tipo} onValueChange={(tipo) => setF((x) => ({ ...x, tipo }))}>
              <SelectTrigger id="nf-tipo"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(TIPO).map(([v, r]) => <SelectItem key={v} value={v}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5"><Label htmlFor="nf-numero">Número *</Label><Input id="nf-numero" inputMode="numeric" value={f.numero} onChange={campo("numero")} /></div>
          <div className="space-y-1.5"><Label htmlFor="nf-serie">Série</Label><Input id="nf-serie" value={f.serie} onChange={campo("serie")} /></div>
          <div className="space-y-1.5"><Label htmlFor="nf-data">Emitida em *</Label><Input id="nf-data" type="date" max={hojeBr()} value={f.emitida_em} onChange={campo("emitida_em")} /></div>
          <div className="space-y-1.5"><Label htmlFor="nf-valor">Valor (R$) *</Label><Input id="nf-valor" type="number" min="0" step="0.01" value={f.valor} onChange={campo("valor")} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="nf-chave">Chave de acesso</Label><Input id="nf-chave" inputMode="numeric" placeholder="44 números" value={f.chave} onChange={campo("chave")} /></div>
          <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="nf-arquivo">PDF ou XML</Label><Input id="nf-arquivo" type="file" accept=".pdf,.xml" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} /></div>
        </div>
        <DialogFooter>
          <Button disabled={!f.numero.trim() || !f.emitida_em || !(Number(f.valor) > 0) || guardar.isPending} onClick={() => guardar.mutate()}>
            {guardar.isPending ? "Guardando…" : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
