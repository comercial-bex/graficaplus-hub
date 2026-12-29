import { Numero, Linha } from "@/components/painel/pecas-do-painel";
import { osPorEtapa } from "@/domain/painel/graficos";
import { osQuePedemAtencao } from "@/domain/os/atencao";
import { osEstaAberta, osEstaEmProducao, osFoiEntregue } from "@/domain/os/etapas";

type Os = { status: string | null; prazo_entrega?: string | null; valor_total?: number | string | null };

const reais = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`;

/** O alto da lista de OS: quantas estão abertas, em que etapa, e quais pedem atenção pelo prazo. */
export function DestaqueDasOs({ os, canSeePrices }: { os: readonly Os[]; canSeePrices: boolean }) {
  const abertas = os.filter((o) => osEstaAberta(o.status));
  const etapas = osPorEtapa(os);
  const maior = Math.max(...etapas.map((e) => e.qtd), 1);
  const atencao = osQuePedemAtencao(os);
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,2.6fr)_minmax(0,1fr)]">
      <section aria-label="OS em aberto" className="cartao-cheio min-w-0 p-5 md:p-6">
        <h2 className="text-base font-bold">Ordens de serviço agora</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-[auto_auto_auto_auto]">
          <Numero grande rotulo="Em aberto" valor={abertas.length} apoio={`de ${os.length} no sistema`} />
          <Numero grande rotulo="Em produção" valor={abertas.filter((o) => osEstaEmProducao(o.status)).length} apoio="na máquina" />
          <Numero grande rotulo="Entregues" valor={os.filter((o) => osFoiEntregue(o.status)).length} apoio="desde o início" />
          {canSeePrices && (
            <Numero grande rotulo="Valor em aberto" valor={reais(abertas.reduce((s, o) => s + Number(o.valor_total ?? 0), 0))} apoio="soma das OS abertas" />
          )}
        </div>
        <h3 className="mt-5 border-t border-border pt-4 text-base font-bold">Onde estão agora</h3>
        <ul className="mt-3 grid gap-2 md:grid-cols-7 md:items-end md:gap-2.5">
          {etapas.map((e) => (
            <li key={e.etapa} className="grid grid-cols-[9rem_minmax(0,1fr)] items-center gap-3 md:grid-cols-1 md:gap-1.5 md:self-start">
              <span className="text-sm leading-tight md:order-2 md:text-xs">{e.etapa}</span>
              <span
                className="flex h-9 min-w-9 max-w-full items-center justify-center rounded-lg text-base font-bold tabular-nums text-[color:var(--cheio-letra)] max-md:w-(--largura)"
                style={
                  {
                    "--largura": `${(100 * e.qtd) / maior}%`,
                    background: e.qtd ? `rgb(255 255 255 / ${0.72 + (0.28 * e.qtd) / maior})` : "rgb(0 0 0 / 0.26)",
                    color: e.qtd ? undefined : "#ffffff",
                  } as React.CSSProperties
                }
              >
                {e.qtd}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Precisam de atenção" className="vidro min-w-0 border p-5 md:p-6">
        <h2 className="text-base font-bold">Precisam de atenção</h2>
        <p className="mt-3 text-3xl font-bold tabular-nums">{atencao.total}</p>
        <p className="mb-3 text-sm text-muted-foreground">pelo prazo, entre as {abertas.length} abertas</p>
        <Linha cor="var(--status-magenta)" nome="Atrasadas" valor={atencao.atrasadas} />
        <Linha cor="var(--status-amber)" nome="Vencem hoje" valor={atencao.hoje} />
        <Linha cor="var(--status-amber)" nome="Vencem amanhã" valor={atencao.amanha} />
        <Linha cor="var(--muted-foreground)" nome="Sem prazo marcado" valor={atencao.semPrazo} />
      </section>
    </div>
  );
}
