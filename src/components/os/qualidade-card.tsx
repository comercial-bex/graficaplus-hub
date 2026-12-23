import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, Camera, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  ehDaEtapaAtual,
  escolherChecklist,
  itensDoChecklist,
  ordenarChecklists,
  rotuloDoChecklist,
  type ChecklistDeQualidade,
} from "@/domain/qualidade/escolher-checklist";
import { motivoParaNaoRegistrar, type ResultadoDaInspecao } from "@/domain/qualidade/decidir-inspecao";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Inspecao = {
  id: string;
  data: string;
  resultado: string;
  observacao: string | null;
  respostas: { item: string; ok: boolean }[] | null;
  fotos: string[] | null;
  responsavel_id: string | null;
};

type Situacao = {
  exige: boolean;
  veredito: string | null;
  aprovada: boolean;
  reprovada: boolean;
  total_inspecoes: number;
};

const RESULTADOS: {
  valor: ResultadoDaInspecao;
  rotulo: string;
  icone: typeof CheckCircle2;
  tom: "default" | "outline" | "destructive";
}[] = [
  { valor: "aprovado", rotulo: "Aprovado", icone: CheckCircle2, tom: "default" },
  { valor: "aprovado_com_ressalva", rotulo: "Aprovado com ressalva", icone: AlertTriangle, tom: "outline" },
  { valor: "retrabalho", rotulo: "Refazer", icone: XCircle, tom: "destructive" },
  { valor: "reprovado", rotulo: "Reprovado", icone: XCircle, tom: "destructive" },
];

const rotuloResultado: Record<string, string> = Object.fromEntries(
  RESULTADOS.map((r) => [r.valor, r.rotulo]),
);

/**
 * Inspeção de qualidade da OS.
 *
 * `fechar_os` exige inspeção aprovada quando a OS tem item com `requer_qualidade`
 * — e essa coluna nasce true, então toda OS real precisa passar por aqui. Nada
 * criava inspeção; era o guarda mais caro da lista, porque trava o fechamento.
 *
 * Reprovar devolve a OS para retrabalho no mesmo passo: sem isso a peça
 * reprovada seguiria para a entrega enquanto alguém lembra de mudar o status.
 */
export function QualidadeDaOS({ osId }: { osId: string }) {
  const qc = useQueryClient();
  const { hasPermission } = useAuth();
  const podeInspecionar = hasPermission("qualidade.manage");

  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  const [observacao, setObservacao] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const { data: situacao } = useQuery({
    queryKey: ["situacao-qualidade", osId],
    queryFn: async (): Promise<Situacao | null> => {
      const { data, error } = await (supabase.rpc as any)("situacao_qualidade_os", {
        p_os_id: osId,
      });
      if (error) throw error;
      return data as Situacao;
    },
  });

  /**
   * Checklists ativos, TODOS.
   *
   * Antes esta consulta pegava o primeiro (`.limit(1)`), o que dá certo
   * enquanto existe um só — e passa a inspecionar impressão com o checklist de
   * acabamento no dia em que o segundo for cadastrado. O erro não apareceria:
   * a tela mostraria uma lista de itens plausível, só que da operação errada.
   *
   * A escolha é explícita quando há mais de um. O padrão é o checklist da etapa
   * em que a OS está e, sem etapa que case, o mais ANTIGO (`escolherChecklist`):
   * a ordem alfabética de `operacao` trocaria o padrão de toda OS a cada lista
   * nova. `select("*")` porque `nome` só existe depois da migração
   * 20261216120000: pedir a coluna pelo nome faria a consulta falhar e a tela
   * dizer "nenhum checklist cadastrado" enquanto a migração não rodasse.
   */
  const { data: checklists = [], isError: erroNosChecklists } = useQuery({
    queryKey: ["checklists-qualidade"],
    enabled: podeInspecionar,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("qualidade_checklists")
        .select("*")
        .eq("ativo", true);
      if (error) throw error;
      return ordenarChecklists((data ?? []) as ChecklistDeQualidade[]);
    },
  });

  const { data: etapaDaOS } = useQuery({
    queryKey: ["os-etapa-qualidade", osId],
    enabled: podeInspecionar,
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("ordens_servico_operacional")
        .select("status")
        .eq("id", osId)
        .maybeSingle();
      return (data?.status as string | null) ?? null;
    },
  });

  const [checklistEscolhido, setChecklistEscolhido] = useState<string>("");

  const checklist = escolherChecklist(checklists, etapaDaOS, checklistEscolhido);

  const { data: inspecoes = [] } = useQuery({
    queryKey: ["inspecoes", osId],
    queryFn: async (): Promise<Inspecao[]> => {
      const { data, error } = await (supabase as any)
        .from("qualidade_inspecoes")
        .select("id, data, resultado, observacao, respostas, fotos, responsavel_id")
        .eq("os_id", osId)
        .order("data", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Inspecao[];
    },
  });

  async function enviarFoto(arquivo: File) {
    setEnviandoFoto(true);
    try {
      const ext = arquivo.name.split(".").pop() ?? "jpg";
      const caminho = `qualidade/${osId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("arquivos-clientes")
        .upload(caminho, arquivo, { contentType: arquivo.type });
      if (error) throw error;
      setFotos((f) => [...f, caminho]);
      toast.success("Foto anexada");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Falha ao enviar a foto");
    } finally {
      setEnviandoFoto(false);
    }
  }

  const registrar = useMutation({
    mutationFn: async (resultado: ResultadoDaInspecao) => {
      const itens = itensDoChecklist(checklist);
      const motivo = motivoParaNaoRegistrar(resultado, itens, marcados, observacao);
      if (motivo) throw new Error(motivo);
      const respostas = itens.map((item) => ({ item, ok: !!marcados[item] }));
      const { error } = await (supabase.rpc as any)("registrar_inspecao", {
        p_os_id: osId,
        p_resultado: resultado,
        p_respostas: respostas,
        p_fotos: fotos,
        p_observacao: observacao || null,
        p_checklist_id: checklist?.id ?? null,
      });
      if (error) throw error;
      return resultado;
    },
    onSuccess: (resultado) => {
      setMarcados({});
      setObservacao("");
      setFotos([]);
      toast.success(
        resultado === "aprovado" || resultado === "aprovado_com_ressalva"
          ? "Inspeção aprovada"
          : "Inspeção registrada — a OS voltou para retrabalho",
      );
      qc.invalidateQueries({ queryKey: ["inspecoes", osId] });
      qc.invalidateQueries({ queryKey: ["situacao-qualidade", osId] });
      qc.invalidateQueries({ queryKey: ["os", osId] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao registrar"),
  });

  const itens = itensDoChecklist(checklist);
  const todosMarcados = itens.length > 0 && itens.every((i) => marcados[i]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Qualidade
          </CardTitle>
          {situacao?.exige && !situacao.aprovada && (
            <Badge variant="destructive" className="font-normal">
              {situacao.reprovada
                ? "reprovada — segura o fechamento"
                : "sem inspeção — segura o fechamento"}
            </Badge>
          )}
          {situacao?.aprovada && (
            <Badge variant="secondary" className="font-normal">
              {rotuloResultado[situacao.veredito ?? ""] ?? "aprovada"}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {podeInspecionar && (
          <div className="space-y-3 rounded-md border p-3">
            {/* Só aparece quando há escolha a fazer. Com um checklist só, o
                seletor seria ruído; com dois, a ausência dele é o defeito. */}
            {checklists.length > 1 && (
              <div className="space-y-1">
                <Label className="text-xs">Checklist</Label>
                <Select
                  value={checklist?.id ?? ""}
                  onValueChange={(id) => {
                    setChecklistEscolhido(id);
                    // A marcação é pelo texto do item: sem limpar, "Quantidade bate
                    // com a OS" marcado numa lista valeria na outra sem ninguém ver.
                    setMarcados({});
                  }}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {checklists.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {rotuloDoChecklist(c)}
                        {ehDaEtapaAtual(c, etapaDaOS) ? " (etapa atual)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {itens.length > 0 ? (
              <div className="space-y-2">
                <Label className="text-xs">Confira antes de decidir</Label>
                {itens.map((item) => (
                  <label key={item} className="flex items-start gap-2 text-sm">
                    <Checkbox
                      className="mt-0.5"
                      checked={!!marcados[item]}
                      onCheckedChange={(v) =>
                        setMarcados((m) => ({ ...m, [item]: v === true }))
                      }
                    />
                    {item}
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {erroNosChecklists
                  ? "Não consegui carregar os checklists. Recarregue a página; se continuar, avise o suporte — a lista não está vazia, só não chegou."
                  : "Nenhum checklist cadastrado — a inspeção fica só com a observação e a foto."}
              </p>
            )}

            <div>
              <Label htmlFor="insp-obs" className="text-xs">
                Observação {"(obrigatória para ressalva, refazer ou reprovar)"}
              </Label>
              <Textarea
                id="insp-obs"
                rows={2}
                placeholder="Ex.: o vermelho saiu alaranjado nas 200 primeiras peças"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="file"
                accept="image/*"
                capture="environment"
                className="max-w-[220px]"
                disabled={enviandoFoto}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void enviarFoto(f);
                  e.target.value = "";
                }}
              />
              {enviandoFoto && <span className="text-sm text-muted-foreground">enviando…</span>}
              {fotos.map((f) => (
                <Badge key={f} variant="secondary" className="gap-1 font-normal">
                  <Camera className="h-3 w-3" /> {f.split("/").pop()}
                </Badge>
              ))}
            </div>

            {itens.length > 0 && !todosMarcados && (
              <p className="text-xs text-amber-600">
                Marque o que você conferiu. Sem nenhum item marcado, só dá para liberar com ressalva
                e com o motivo escrito.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {RESULTADOS.map((r) => (
                <Button
                  key={r.valor}
                  variant={r.tom === "default" ? "default" : "outline"}
                  size="sm"
                  disabled={registrar.isPending}
                  className={r.tom === "destructive" ? "text-destructive" : undefined}
                  onClick={() => registrar.mutate(r.valor)}
                >
                  <r.icone className="h-4 w-4 mr-1" /> {r.rotulo}
                </Button>
              ))}
            </div>
          </div>
        )}

        {inspecoes.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            Nenhuma inspeção registrada.{" "}
            {situacao?.exige
              ? "Esta OS tem item que exige conferência — sem ela o fechamento fica travado."
              : ""}
          </div>
        ) : (
          <div className="divide-y rounded-md border text-sm">
            {inspecoes.map((i) => {
              const ok = i.resultado === "aprovado" || i.resultado === "aprovado_com_ressalva";
              const naoConformes = (i.respostas ?? []).filter((r) => !r.ok);
              return (
                <div key={i.id} className="space-y-1 p-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <Badge variant={ok ? "secondary" : "destructive"} className="font-normal">
                      {rotuloResultado[i.resultado] ?? i.resultado}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(i.data).toLocaleString("pt-BR")}
                    </span>
                    {(i.fotos?.length ?? 0) > 0 && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Camera className="h-3 w-3" /> {i.fotos!.length}
                      </span>
                    )}
                  </div>
                  {i.observacao && <div className="text-muted-foreground">{i.observacao}</div>}
                  {naoConformes.length > 0 && (
                    <div className="text-xs text-amber-600">
                      Não conformes: {naoConformes.map((r) => r.item).join(" · ")}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
