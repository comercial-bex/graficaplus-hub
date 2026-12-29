import { Bar, BarChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { contasDoMes } from "@/domain/painel/graficos";
import { Linha, Numero } from "@/components/painel/pecas-do-painel";
import { Carregando } from "@/components/bex/Carregando";

type Contas = ReturnType<typeof contasDoMes>;

const reais = (n: number) => `${n < 0 ? "-" : ""}R$ ${Math.abs(Math.round(n)).toLocaleString("pt-BR")}`;
const mil = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(n));

function Legenda({ cor, children }: { cor: string; children: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: cor }} />
      {children}
    </li>
  );
}

/** As contas a pagar do mês, dia por dia: o que já foi pago e o que ainda está em aberto. */
export function ContasDoMes({ contas, hoje, erro }: { contas?: Contas; hoje: string; erro?: string }) {
  const temConta = contas?.dias.some((d) => d.pagas + d.abertas > 0);
  const rotuloDeHoje = contas?.dias.find((d) => d.data === hoje)?.rotulo;
  const semanas = (contas?.dias ?? []).filter((d) => d.folga);
  return (
    <section aria-label="Contas a pagar do mês" className="vidro min-w-0 border p-5 md:p-6">
      <h2 className="text-base font-bold">Contas a pagar do mês</h2>
      {erro ? (
        <p role="alert" className="mt-3 text-sm text-destructive">Não consegui ler as contas agora: {erro}</p>
      ) : !contas ? (
        <Carregando linhas={4} />
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Numero rotulo="Pago" valor={reais(contas.pago)} apoio="contas deste mês" />
            <Numero rotulo="Vence hoje" valor={reais(contas.deHoje)} apoio={rotuloDeHoje} />
            <Numero rotulo="A vencer no mês" valor={reais(contas.aVencer)} apoio="contando hoje" />
            <Numero rotulo="Vencido sem baixa" valor={reais(contas.vencido)} apoio={contas.vencido > 0 ? "pague ou dê a baixa" : "nada vencido"} />
          </div>
          {temConta ? (
            <>
              <ul className="mb-2 mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <Legenda cor="var(--chart-1)">Pagas</Legenda>
                <Legenda cor="var(--chart-2)">Em aberto</Legenda>
                <Legenda cor="rgb(255 255 255 / 0.22)">Fim de semana</Legenda>
              </ul>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={contas.dias} barCategoryGap={3} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  {semanas.map((d) => (
                    <ReferenceArea key={d.data} x1={d.rotulo} x2={d.rotulo} fill="#ffffff" fillOpacity={0.09} />
                  ))}
                  <XAxis
                    dataKey="rotulo"
                    tick={{ fontSize: 13, fill: "var(--foreground)" }}
                    tickLine={false}
                    axisLine={{ stroke: "var(--muted-foreground)" }}
                    minTickGap={26}
                  />
                  <YAxis tick={{ fontSize: 13, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={56} tickFormatter={mil} />
                  <Tooltip
                    contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "0.75rem", fontSize: "14px" }}
                    itemStyle={{ color: "var(--popover-foreground)" }}
                    labelStyle={{ color: "var(--popover-foreground)", fontWeight: 700 }}
                    cursor={{ fill: "#ffffff", fillOpacity: 0.08 }}
                    formatter={(n) => reais(Number(n))}
                  />
                  <Bar dataKey="pagas" name="Pagas" stackId="c" fill="var(--chart-1)" maxBarSize={30} radius={3} isAnimationActive={false} />
                  <Bar dataKey="abertas" name="Em aberto" stackId="c" fill="var(--chart-2)" maxBarSize={30} radius={3} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
              <p className="mt-2 text-sm text-muted-foreground">Cada conta aparece no dia em que vence.</p>
            </>
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">Nenhuma conta a pagar cadastrada para este mês.</p>
          )}
        </>
      )}
    </section>
  );
}

/** O que entrou menos o que saiu no mês, e o que ainda falta pagar. Só dinheiro de verdade. */
export function SaldoDoMes({ entrou, saiu, contas }: { entrou: number; saiu: number; contas: Contas }) {
  const saldo = entrou - saiu;
  const parte = entrou > 0 ? Math.round((100 * saldo) / entrou) : null;
  const falta = contas.aVencer + contas.vencido;
  return (
    <section aria-label="Saldo do mês" className="cartao-cheio min-w-0 p-5 md:p-6">
      <h2 className="text-base font-bold">Saldo do mês</h2>
      <p className="mt-3 whitespace-nowrap text-3xl font-bold tabular-nums tracking-tight">{reais(saldo)}</p>
      <p className="text-sm">entrou menos saiu, até hoje</p>
      {parte != null && (
        <div className="mt-4 rounded-2xl bg-muted p-4 text-sm">
          <p className="flex justify-between gap-3">
            <span>{parte >= 0 ? "Sobrou do que entrou" : "Saiu a mais do que entrou"}</span>
            <strong className="tabular-nums">{Math.abs(parte)}%</strong>
          </p>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(Math.max(parte, 0), 100)}%` }} />
          </div>
        </div>
      )}
      <div className="mt-3">
        <Linha nome="Entrou" valor={reais(entrou)} />
        <Linha nome="Saiu" valor={reais(-saiu)} />
        <Linha nome="Ainda a pagar no mês" valor={reais(-falta)} />
        <Linha nome="Sobra depois das contas" valor={reais(saldo - falta)} />
      </div>
    </section>
  );
}
