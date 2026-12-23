import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  comecar,
  pedidoPronto,
  responderAoCliente,
  type EstadoDaConversa,
} from "@/domain/autoatendimento/conversa";
import type { CatalogoDoAutoatendimento } from "@/domain/autoatendimento/previa";
import { ChaveDoAutoatendimento } from "@/components/whatsapp/chave-do-autoatendimento";
import { catalogoDoAutoatendimento } from "@/lib/api/autoatendimento.functions";
import { criarRascunhoDaIa } from "@/lib/api/orcamento-ia.functions";
import { mensagemErro } from "@/lib/erros";

/**
 * O ensaio do autoatendimento: a pessoa da equipe faz o papel do cliente. A conversa roda aqui na tela, sem IA e sem
 * WhatsApp. No fim aparece o orçamento prévio, que só vira rascunho se alguém pedir.
 */
export function EnsaioDoAutoatendimento() {
  const catalogo = useQuery({
    queryKey: ["autoatendimento", "catalogo"],
    queryFn: () => catalogoDoAutoatendimento(),
  });
  if (catalogo.isPending)
    return <p className="text-sm text-muted-foreground">Carregando os produtos...</p>;
  if (catalogo.isError)
    return <p className="text-sm text-destructive">{mensagemErro(catalogo.error)}</p>;
  return (
    <div className="space-y-4">
      <ChaveDoAutoatendimento />
      <Conversa catalogo={catalogo.data} />
    </div>
  );
}

type Fala = { de: "cliente" | "grafica"; texto: string };

function abrir(catalogo: CatalogoDoAutoatendimento): { estado: EstadoDaConversa; falas: Fala[] } {
  const inicio = comecar(catalogo);
  return { estado: inicio.estado, falas: inicio.falas.map((texto) => ({ de: "grafica", texto })) };
}

function Conversa({ catalogo }: { catalogo: CatalogoDoAutoatendimento }) {
  const [conversa, setConversa] = useState(() => abrir(catalogo));
  const [texto, setTexto] = useState("");
  const { estado, falas } = conversa;
  const lista = useRef<HTMLDivElement>(null);
  // A fala nova fica à vista: a conversa é maior que a caixa.
  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [falas.length]);
  const acabou = estado.passo === "pronto" || estado.passo === "equipe";
  const pedido = pedidoPronto(estado, catalogo);

  function mandar() {
    const mensagem = texto.trim();
    if (!mensagem || acabou) return;
    const r = responderAoCliente(estado, mensagem, catalogo);
    setConversa({
      estado: r.estado,
      falas: [
        ...falas,
        { de: "cliente", texto: mensagem },
        ...r.falas.map((t): Fala => ({ de: "grafica", texto: t })),
      ],
    });
    setTexto("");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Você é o cliente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div
            ref={lista}
            className="max-h-[55vh] space-y-2 overflow-y-auto"
            data-testid="conversa-do-autoatendimento"
            aria-live="polite"
          >
            {falas.map((f, i) => (
              <div
                key={i}
                className={`w-fit max-w-[85%] whitespace-pre-wrap rounded-lg border p-2 text-sm ${f.de === "cliente" ? "ml-auto bg-muted" : "bg-card"}`}
              >
                {f.texto}
              </div>
            ))}
          </div>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              mandar();
            }}
          >
            <Input
              className="min-w-0 basis-full sm:flex-1 sm:basis-0"
              aria-label="Resposta do cliente"
              placeholder={acabou ? "A conversa terminou" : "Responda como o cliente"}
              value={texto}
              disabled={acabou}
              onChange={(e) => setTexto(e.target.value)}
            />
            <Button type="submit" disabled={acabou || !texto.trim()}>
              Enviar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setConversa(abrir(catalogo));
                setTexto("");
              }}
            >
              Começar de novo
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">O que chega para a equipe</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm" data-testid="pedido-do-autoatendimento">
          {estado.passo === "equipe" && (
            <>
              <Badge variant="secondary">Passou para a equipe</Badge>
              <p>Motivo: {estado.motivo}.</p>
            </>
          )}
          {!acabou && (
            <p className="text-muted-foreground">
              O orçamento prévio aparece aqui quando o cliente confirmar o pedido.
            </p>
          )}
          {pedido && !pedido.mensagem && (
            <p>
              Este produto está sem preço vigente para a quantidade pedida. O cliente não recebe
              valor: a equipe precisa orçar.
            </p>
          )}
          {pedido?.mensagem && (
            <>
              <Badge>Esperando aprovação</Badge>
              <div className="whitespace-pre-wrap rounded border p-2">{pedido.mensagem}</div>
              <p className="text-xs text-muted-foreground">
                O cliente ainda não viu este valor. Ele só recebe depois que o gestor ou o
                administrador aprovar.
              </p>
            </>
          )}
          {pedido && <CriarRascunho falas={falas} pedido={pedido} />}
        </CardContent>
      </Card>
    </div>
  );
}

function CriarRascunho({
  falas,
  pedido,
}: {
  falas: Fala[];
  pedido: NonNullable<ReturnType<typeof pedidoPronto>>;
}) {
  const [nome, setNome] = useState("");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const criar = useMutation({
    mutationFn: () =>
      criarRascunhoDaIa({
        data: {
          contato_nome: nome.trim(),
          pedido: falas
            .map((f) => `${f.de === "cliente" ? "Cliente" : "Bex Print"}: ${f.texto}`)
            .join("\n"),
          leitura: pedido.leitura,
          exige_aprovacao: true,
        },
      }),
    onSuccess: (r) => {
      if (r.falharam.length > 0)
        toast.warning(`O rascunho foi criado, mas falta conferir: ${r.falharam.join(", ")}.`);
      else toast.success("Rascunho criado. Ele espera a aprovação do gestor ou do administrador.");
      void qc.invalidateQueries({ queryKey: ["orcamentos"] });
      void navigate({ to: "/orcamentos/$id", params: { id: r.orcamento_id } });
    },
    onError: (e) => toast.error(mensagemErro(e)),
  });
  return (
    <div className="space-y-2 border-t pt-3">
      <Label htmlFor="autoatendimento-nome">Nome do cliente</Label>
      <Input id="autoatendimento-nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      <Button
        className="w-full"
        disabled={!nome.trim() || criar.isPending}
        onClick={() => criar.mutate()}
      >
        {criar.isPending ? "Criando..." : "Criar rascunho do orçamento"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Cria um orçamento em rascunho de verdade. Nada é enviado ao cliente.
      </p>
    </div>
  );
}
