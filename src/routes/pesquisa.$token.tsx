import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { mensagemErro } from "@/lib/erros";
import { LOGO_FUNDO_CLARO } from "@/lib/marca";
import { obterPesquisaPublica, responderPesquisaPublica } from "@/lib/api/pesquisa.functions";

/** A pesquisa do pós-venda, aberta pelo cliente no celular a partir do WhatsApp, sem login. */
export const Route = createFileRoute("/pesquisa/$token")({
  head: () => ({
    meta: [
      { title: "Como foi o seu pedido? Bex Print" },
      {
        name: "description",
        content: "Conte em menos de um minuto como foi o seu pedido na Bex Print.",
      },
      { name: "robots", content: "noindex, nofollow" },
      // O token está no endereço: não pode vazar no Referer.
      { name: "referrer", content: "no-referrer" },
    ],
  }),
  component: PesquisaPage,
});

const NOTAS = Array.from({ length: 11 }, (_, i) => i);

function PesquisaPage() {
  const { token } = Route.useParams();
  const [nota, setNota] = useState<number | null>(null);
  const [comentario, setComentario] = useState("");

  const consulta = useQuery({
    queryKey: ["pesquisa-publica", token],
    queryFn: () => obterPesquisaPublica({ data: { token } }),
    refetchOnWindowFocus: false,
  });

  const responder = useMutation({
    mutationFn: (n: number) => responderPesquisaPublica({ data: { token, nota: n, comentario } }),
    onSuccess: (r) => {
      if (!r.ok && r.codigo !== "ja_respondida")
        toast.error("Não foi possível registrar sua resposta. Tente de novo.");
      if (!r.ok) void consulta.refetch();
    },
    onError: (e) => toast.error(mensagemErro(e, "Não foi possível registrar sua resposta")),
  });

  if (consulta.isPending) {
    return (
      <Moldura>
        <p className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Abrindo a pesquisa…
        </p>
      </Moldura>
    );
  }

  if (consulta.isError) {
    return (
      <Moldura>
        <Aviso titulo="Não foi possível abrir agora" texto={mensagemErro(consulta.error)} />
        <Button
          variant="outline"
          className="h-11 text-base"
          onClick={() => void consulta.refetch()}
        >
          Tentar de novo
        </Button>
      </Moldura>
    );
  }

  const p = consulta.data;
  if (p.codigo === "nao_encontrada") {
    return (
      <Moldura>
        <Aviso
          titulo="Link inválido"
          texto="Este link de pesquisa não existe. Confira o endereço na mensagem que você recebeu."
        />
      </Moldura>
    );
  }
  if (responder.data?.ok || p.codigo === "ja_respondida") {
    return (
      <Moldura>
        <Aviso
          titulo="Obrigado pela resposta!"
          texto="Sua avaliação foi registrada e a nossa equipe vai ler."
        />
      </Moldura>
    );
  }

  return (
    <Moldura>
      <header className="space-y-1">
        <h1 className="text-2xl font-black tracking-tight">Como foi o seu pedido?</h1>
        {p.numero && (
          <p className="text-muted-foreground">
            Pedido nº {p.numero}
            {p.titulo ? `: ${p.titulo}` : ""}
          </p>
        )}
      </header>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (nota !== null && !responder.isPending) responder.mutate(nota);
        }}
      >
        <fieldset className="space-y-3">
          <legend className="text-base font-medium">
            De 0 a 10, quanto você recomendaria a Bex Print a um amigo ou colega?
          </legend>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-11">
            {NOTAS.map((n) => (
              <label key={n} className="cursor-pointer">
                <input
                  type="radio"
                  name="nota"
                  value={n}
                  checked={nota === n}
                  onChange={() => setNota(n)}
                  className="peer sr-only"
                />
                <span className="grid h-12 place-items-center rounded-md border text-base font-bold peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                  {n}
                </span>
              </label>
            ))}
          </div>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>0: de jeito nenhum</span>
            <span>10: com certeza</span>
          </div>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="comentario" className="text-base">
            Quer contar o motivo? (opcional)
          </Label>
          <Textarea
            id="comentario"
            className="text-base"
            rows={4}
            maxLength={2000}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        </div>

        <Button
          type="submit"
          className="h-12 w-full text-base"
          disabled={nota === null || responder.isPending}
        >
          {responder.isPending ? "Enviando…" : "Enviar resposta"}
        </Button>
      </form>
    </Moldura>
  );
}

function Moldura({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-xl space-y-6 p-4 py-8">
        {/* A logo tem letras pretas: sempre numa placa branca, também no tema escuro. */}
        <div className="inline-flex rounded-lg bg-white px-3 py-2 ring-1 ring-black/5">
          <img
            src={LOGO_FUNDO_CLARO}
            alt="Bex Print"
            width={1165}
            height={533}
            className="h-10 w-auto"
          />
        </div>
        {children}
      </div>
    </main>
  );
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div role="status" className="space-y-1">
      <h1 className="text-2xl font-black tracking-tight">{titulo}</h1>
      <p className="text-base text-muted-foreground">{texto}</p>
    </div>
  );
}
