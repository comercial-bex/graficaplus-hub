import { osEstaAberta } from "@/domain/os/etapas";
import { diasAte } from "@/domain/os/prazo";

/**
 * As OS abertas que o prazo já cobra: atrasadas, para hoje e para amanhã. `total` soma só
 * essas três; a OS sem prazo é contada à parte, porque não se sabe se está atrasada.
 */
export function osQuePedemAtencao(os: readonly { status: string | null; prazo_entrega?: string | null }[], agora = new Date()) {
  const r = { atrasadas: 0, hoje: 0, amanha: 0, semPrazo: 0 };
  for (const o of os) {
    if (!osEstaAberta(o.status)) continue;
    const dias = diasAte(o.prazo_entrega, agora);
    if (dias === null) r.semPrazo += 1;
    else if (dias < 0) r.atrasadas += 1;
    else if (dias === 0) r.hoje += 1;
    else if (dias === 1) r.amanha += 1;
  }
  return { ...r, total: r.atrasadas + r.hoje + r.amanha };
}
