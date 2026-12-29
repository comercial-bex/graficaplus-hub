/**
 * Telas com o visual de vidro fumê sobre foto e destaque magenta (29/12/2026, escolha do dono).
 *
 * Começa pelo Painel, pela lista de Ordens de serviço e pelo Quadro. O layout
 * (route.tsx) põe "dark tela-vidro" no <main> (o fumê é escuro nos dois temas), e as
 * cores moram no bloco VIDRO de src/styles.css. As outras telas continuam no visual de sempre até entrarem aqui.
 */
const TELAS_DE_VIDRO = new Set(["/dashboard", "/os", "/kanban"]);

export function ehTelaDeVidro(pathname: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return TELAS_DE_VIDRO.has(p);
}
