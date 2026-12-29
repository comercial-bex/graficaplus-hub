import { Area, AreaChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { picos, vendidoPorDia } from "@/domain/painel/graficos";
import { Numero } from "@/components/painel/pecas-do-painel";

const reais = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`;
const curto = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(Math.round(n)));

/**
 * O cartão de destaque do Painel: o faturamento do mês, dia por dia. É o valor das OS
 * criadas no mês, sem as canceladas; não é dinheiro recebido, nem o "vendido" da Meta do
 * mês, que conta o orçamento aprovado. O lucro só aparece
 * para quem vê o financeiro, e só das OS com o custo completo.
 */
export function FaturamentoDoMes({
  os,
  hoje,
  lucro,
}: {
  os: Parameters<typeof vendidoPorDia>[0];
  hoje: string;
  lucro?: { real: number | null; osComparadas: number };
}) {
  const v = vendidoPorDia(os, hoje);
  const comValor = new Set(picos(v.dias));
  const mes = new Date(`${hoje}T12:00:00`).toLocaleDateString("pt-BR", { month: "long" });
  return (
    <section aria-label="Faturamento do mês" className="cartao-cheio flex min-w-0 flex-col p-5 md:p-6">
      <h2 className="text-base font-bold">{lucro ? "Faturamento e lucro" : "Faturamento"} de {mes}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3 sm:divide-x sm:divide-border sm:[&>*+*]:pl-5">
        <Numero grande rotulo="Faturamento" valor={reais(v.total)} apoio={`valor das ${v.quantas} OS criadas no mês`} />
        {lucro && (
          <Numero
            grande
            rotulo="Lucro"
            valor={lucro.real == null ? "—" : reais(lucro.real)}
            apoio={lucro.osComparadas > 0 ? `das ${lucro.osComparadas} OS com o custo completo` : "nenhuma OS do mês com o custo completo"}
          />
        )}
        <Numero grande rotulo="Média por OS" valor={v.quantas ? reais(v.total / v.quantas) : "—"} apoio="faturamento dividido pelas OS" />
      </div>
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-border pt-4 text-sm">
        <h3 className="text-base font-bold">Faturamento por dia</h3>
        {v.maior && (
          <p>
            Média dos dias com OS {reais(v.media)}, maior em {v.maior.rotulo}
          </p>
        )}
      </div>
      {v.maior ? (
        <div className="relative min-h-[270px] flex-1">
        <div className="absolute inset-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={v.dias} margin={{ top: 28, right: 24, bottom: 0, left: 24 }}>
            <defs>
              <linearGradient id="faturamento-do-mes" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ffffff" stopOpacity={0.5} />
                <stop offset="1" stopColor="#ffffff" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#ffffff" strokeOpacity={0.18} strokeDasharray="2 4" />
            <XAxis dataKey="rotulo" tick={{ fontSize: 13, fill: "#ffffff" }} tickLine={false} axisLine={false} minTickGap={40} />
            <YAxis hide />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: "0.75rem", fontSize: "14px" }}
              itemStyle={{ color: "var(--popover-foreground)" }}
              labelStyle={{ color: "var(--popover-foreground)", fontWeight: 700 }}
              cursor={{ stroke: "#ffffff", strokeOpacity: 0.5 }}
              formatter={(n) => [reais(Number(n)), "Faturamento"]}
            />
            <ReferenceLine y={v.media} stroke="#ffffff" strokeDasharray="5 4" strokeOpacity={0.9} />
            <Area type="linear" dataKey="valor" stroke="#ffffff" strokeWidth={2.5} fill="url(#faturamento-do-mes)" isAnimationActive={false} dot={{ r: 3, fill: "#ffffff", strokeWidth: 0, fillOpacity: 1 }} activeDot={{ r: 6 }}>
              <LabelList
                dataKey="valor"
                content={({ x, y, index, value }) =>
                  comValor.has(Number(index)) ? (
                    <text x={Number(x)} y={Number(y) - 12} textAnchor="middle" fontSize={13} fontWeight={700} fill="#ffffff">
                      {curto(Number(value))}
                    </text>
                  ) : null
                }
              />
            </Area>
          </AreaChart>
        </ResponsiveContainer>
        </div>
        </div>
      ) : (
        <p className="py-10 text-center text-sm">Nenhuma OS com valor neste mês ainda.</p>
      )}
    </section>
  );
}

