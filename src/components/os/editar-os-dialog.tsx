import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { useEquipeDaProducao } from "@/components/kanban/aval-do-gestor";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { mensagemErro } from "@/lib/erros";
import { PRIORIDADE } from "@/domain/os/prioridade";

type OsEditavel = {
  id: string;
  numero: number | string;
  titulo: string | null;
  briefing: string | null;
  prazo_entrega: string | null;
  prioridade: number | null;
  responsavel_id: string | null;
};

const doBanco = (os: OsEditavel) => ({
  titulo: os.titulo ?? "",
  briefing: os.briefing ?? "",
  prazo: (os.prazo_entrega ?? "").slice(0, 10),
  prioridade: String(os.prioridade ?? 3),
  responsavel: os.responsavel_id ?? "",
});

/**
 * Editar a OS (23/12/2026): título, briefing, prazo, prioridade e responsável. Até aqui só se escolhiam ao criar.
 * Preço e peças continuam na aba Itens, e a etapa, na lista de etapas. Quem confere é `editar_os`.
 */
export function EditarOsDialog({
  os,
  aberto,
  onFechar,
}: {
  os: OsEditavel;
  aberto: boolean;
  onFechar: () => void;
}) {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const podeTrocarResponsavel = hasPermission("os.assign");
  const equipe = useEquipeDaProducao(aberto && podeTrocarResponsavel);
  const [form, setForm] = useState(() => doBanco(os));

  // Só ao abrir: uma atualização da OS por baixo não apaga o que a pessoa está digitando.
  useEffect(() => {
    if (aberto) setForm(doBanco(os));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, os.id]);

  const salvar = useMutation({
    mutationFn: async () => {
      const { data, error } = await (supabase.rpc as any)("editar_os", {
        p_os_id: os.id,
        p_titulo: form.titulo,
        p_briefing: form.briefing,
        p_prazo_entrega: form.prazo,
        p_prioridade: Number(form.prioridade),
        p_responsavel_id: form.responsavel || null,
      });
      if (error) throw error;
      return data as { mudou?: boolean } | null;
    },
    onSuccess: (r) => {
      if (r?.mudou === false) toast.info("Nada mudou nesta OS.");
      else toast.success(`OS #${os.numero} atualizada`, { description: "O cliente não recebe aviso desta mudança." });
      for (const chave of [["os", os.id], ["os-list"], ["kanban-os"], ["kanban-bloqueios"], ["painel-producao"]]) {
        void qc.invalidateQueries({ queryKey: chave });
      }
      onFechar();
    },
    onError: (e) => toast.error(mensagemErro(e)),
  });

  const incompleto = !form.titulo.trim() || !form.prazo;

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && !salvar.isPending && onFechar()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar a OS #{os.numero}</DialogTitle>
          <DialogDescription>Peças e preço ficam na aba Itens. O cliente não recebe aviso.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="editar-os-titulo">Título *</Label>
            <Input
              id="editar-os-titulo"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="editar-os-prazo">Prazo de entrega *</Label>
              <Input
                id="editar-os-prazo"
                type="date"
                value={form.prazo}
                onChange={(e) => setForm({ ...form, prazo: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editar-os-prioridade">Prioridade</Label>
              <Select value={form.prioridade} onValueChange={(prioridade) => setForm({ ...form, prioridade })}>
                <SelectTrigger id="editar-os-prioridade">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORIDADE).map(([valor, rotulo]) => (
                    <SelectItem key={valor} value={valor}>
                      {rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {podeTrocarResponsavel && (
            <div className="space-y-2">
              <Label htmlFor="editar-os-responsavel">Responsável</Label>
              <Select value={form.responsavel} onValueChange={(responsavel) => setForm({ ...form, responsavel })}>
                <SelectTrigger id="editar-os-responsavel">
                  <SelectValue placeholder={equipe.isPending ? "Carregando a equipe…" : "Escolha uma pessoa"} />
                </SelectTrigger>
                <SelectContent>
                  {(equipe.data ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome ?? "Sem nome"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {equipe.error && (
                <p role="alert" className="text-sm text-destructive">
                  Não foi possível carregar a equipe: {mensagemErro(equipe.error)}
                </p>
              )}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="editar-os-briefing">Briefing</Label>
            <Textarea
              id="editar-os-briefing"
              rows={4}
              value={form.briefing}
              onChange={(e) => setForm({ ...form, briefing: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onFechar} disabled={salvar.isPending}>
            Voltar
          </Button>
          <Button onClick={() => salvar.mutate()} disabled={incompleto || salvar.isPending}>
            {salvar.isPending ? "Salvando…" : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
