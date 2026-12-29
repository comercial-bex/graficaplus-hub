import { AlertaWhatsapp } from "@/components/whatsapp/alerta-whatsapp";
import {
  createFileRoute,
  Link,
  Outlet,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, type CSSProperties } from "react";
import { ChevronLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { destinoParaLevarAoLogin } from "@/domain/acesso/destino-apos-login";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { InstalarApp } from "@/components/pwa/instalar-app";
import { ThemeToggle } from "@/components/bex/ThemeToggle";
import { DespachanteDeAvisos } from "@/components/whatsapp/despachante-de-avisos";
import { AbasDaTela } from "@/components/menu/abas-da-tela";
import { LARGURA_DO_MENU, LARGURA_DO_TRILHO } from "@/components/menu/menu-lateral";
import { getRoutePermissions, permissionLabels } from "@/lib/permissions";
// Nome da tela pela árvore do menu — no celular o cabeçalho é a única
// referência de "onde estou", já que o menu fica recolhido. Antes vinha do
// pedaço da URL, e o celular mostrava "Breakdown-3d" e "A-receber".
import { nomeDaTela } from "@/lib/menu";
import { ehTelaCheia } from "@/lib/tela-cheia";
import { ehTelaDeVidro } from "@/lib/tela-vidro";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { user, loading, hasPermission, roles, signOut } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const href = useRouterState({ select: (s) => s.location.href });
  const jaEsteveLogado = useRef(false);
  const noInicio = pathname === "/dashboard" || pathname === "/dashboard/";
  const requiredPermissions = getRoutePermissions(pathname);
  // Lista vazia no mapa = qualquer conta com papel (o "Meu perfil" de cada um).
  // Rota fora do mapa continua barrada: o guarda é deny-by-default.
  const canAccessRoute =
    requiredPermissions !== null &&
    (requiredPermissions.length === 0 || requiredPermissions.some(hasPermission));
  // A caixa do WhatsApp ocupa a janela inteira abaixo do topo e a página não
  // rola (12/11/2026). Só quando a pessoa pode abri-la: o "Acesso restrito" é
  // uma página comum, com a rolagem de sempre.
  const telaCheia = canAccessRoute && ehTelaCheia(pathname);

  // O parceiro revendedor não usa o sistema da equipe: o painel dele mora em
  // /parceiro. Sem o desvio, o login o mandaria ao /dashboard e ele cairia no
  // "Acesso restrito" — a primeira tela de um parceiro novo seria um erro.
  const somenteParceiro = roles.length > 0 && roles.every((r) => r === "parceiro");
  // O cliente com login entra pelo portal dele: no Início da equipe ele só
  // veria "Acesso restrito".
  const somenteCliente = roles.length > 0 && roles.every((r) => r === "cliente");

  useEffect(() => {
    if (loading) return;
    if (user) {
      jaEsteveLogado.current = true;
      return;
    }
    // Quem CHEGOU por um link sem estar logado leva o destino até o login, que
    // devolve a pessoa para cá depois da senha — o QR da TV da Oficina, lido
    // pela câmera do celular, abre o navegador sem sessão e perdia o código.
    // Quem SAIU não leva nada: o próximo a entrar neste aparelho cairia na
    // tela do anterior.
    const destino = jaEsteveLogado.current ? null : destinoParaLevarAoLogin(href);
    navigate({ to: "/login", search: destino ? { destino } : {} });
  }, [loading, user, navigate, href]);

  useEffect(() => {
    if (!loading && user && somenteParceiro) navigate({ to: "/parceiro" });
  }, [loading, user, somenteParceiro, navigate]);

  useEffect(() => {
    if (!loading && user && somenteCliente && noInicio) navigate({ to: "/portal-cliente" });
  }, [loading, user, somenteCliente, noInicio, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Carregando...</div>
      </div>
    );
  }
  if (!user || somenteParceiro) return null;

  // Quem acabou de se cadastrar entra sem papel nenhum. Sem este desvio, o guarda
  // deny-by-default responde "Acesso restrito" — conta criada com sucesso e uma
  // tela de erro na cara, que lê como defeito do sistema.
  if (roles.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="h-1.5" style={{ background: "var(--gradient-cmyk)" }} />
        <div className="mx-auto max-w-lg px-6 py-20 text-center space-y-4">
          <h1 className="text-2xl font-semibold tracking-tight">Aguardando liberação</h1>
          <p className="text-muted-foreground">
            Sua conta está criada e o acesso ainda não foi liberado. Um administrador precisa
            escolher o que você pode ver — avise a equipe se estiver demorando.
          </p>
          <p className="text-sm text-muted-foreground">
            Conectado como <span className="font-medium text-foreground">{user.email}</span>
          </p>
          <button
            type="button"
            onClick={() => signOut()}
            className="text-sm underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  return (
    // Trilho de módulos (4rem) + painel: aberto, o menu tem 20,5rem; recolhido,
    // sobra o trilho. Os valores moram em menu-lateral.tsx, ao lado do desenho.
    <SidebarProvider
      style={
        { "--sidebar-width": LARGURA_DO_MENU, "--sidebar-width-icon": LARGURA_DO_TRILHO } as CSSProperties
      }
    >
      <div
        className={cn(
          "flex w-full bg-background",
          // Telas cheias (a caixa do WhatsApp): a casca tem a altura da janela e
          // quem rola é o que está dentro dela, não a página (12/11/2026).
          telaCheia ? "h-dvh overflow-hidden" : "min-h-screen",
        )}
      >
        <AppSidebar />
        <div className={cn("flex-1 flex flex-col min-w-0", telaCheia && "min-h-0")}>
          {/* Topo azul-marinho (#121f3b), como o do Holdprint que o dono aprovou
              em 31/10/2026; letra clara com contraste calculado em tests/casca-topo-e-cabecalho. */}
          <header className="h-14 flex items-center gap-2 md:gap-3 bg-topbar text-topbar-foreground px-2 md:px-4 sticky top-0 z-30 relative shadow-sm">
            {/* No celular o gatilho do menu é o alvo principal: 44px */}
            <SidebarTrigger className="h-11 w-11 text-topbar-foreground hover:bg-white/10 hover:text-white" />
            {!noInicio && (
              <button
                type="button"
                onClick={() => router.history.back()}
                aria-label="Voltar"
                className="md:hidden inline-flex h-11 items-center gap-0.5 rounded-md pl-1 pr-2 text-sm text-topbar-foreground hover:bg-white/10"
              >
                <ChevronLeft className="h-5 w-5" /> Voltar
              </button>
            )}
            <h1 className="md:hidden min-w-0 flex-1 truncate text-base font-semibold leading-tight">
              {nomeDaTela(pathname)}
            </h1>
            <div className="hidden md:flex min-w-0 items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--bex-lime)] animate-pulse" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{nomeDaTela(pathname)}</p>
                <p className="font-mono text-xs uppercase tracking-widest text-topbar-foreground/70">BEX Print OS · Online</p>
              </div>
            </div>
            <div className="hidden md:block flex-1" />
            <ThemeToggle noTopo />
            <div className="hidden sm:block font-mono text-xs uppercase tracking-wider text-topbar-foreground/80 truncate max-w-[200px]">
              {user.email}
            </div>
            {/* CMYK footer line */}
            <div
              className="absolute bottom-0 left-0 right-0 h-[2px]"
              style={{ background: "var(--gradient-cmyk)" }}
            />
          </header>
          {/* Fundo liso: o fundo de pontos poluía a tela (31/10/2026, pedido do dono). */}
          <main
            className={cn(
              "flex-1 bg-background",
              canAccessRoute && ehTelaDeVidro(pathname) && "dark tela-vidro",
              // `relative`: o texto `sr-only` (position: absolute) de dentro de uma
              // lista que rola, sem um pai posicionado, tem a janela como bloco de
              // referência e fazia a PÁGINA rolar (medido no laboratório em
              // 12/11/2026: 1144 px de rolagem com a janela de 800). Com o <main>
              // posicionado e `overflow-hidden`, nada escapa.
              telaCheia
                ? "relative flex min-h-0 flex-col overflow-hidden p-0"
                : "p-4 md:p-7 lg:p-8 overflow-auto",
            )}
          >
            {canAccessRoute ? (
              <>
                <AlertaWhatsapp />
                {/* As telas que moram atrás da mesma entrada do menu (o hub):
                    uma barra só, aqui, em vez de cada tela desenhar a sua. */}
                <AbasDaTela />
                <Outlet />
              </>
            ) : (
              <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center gap-3 text-center">
                <h1 className="text-2xl font-semibold tracking-tight">Acesso restrito</h1>
                <p className="text-muted-foreground">
                  Esta tela não é do seu papel. Se você precisa dela, fale com a gerência.
                </p>
                <Link
                  to="/dashboard"
                  className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-md bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto"
                >
                  Ir para o início
                </Link>
                {/* Slugs de permissão só para quem administra o mapa de rotas */}
                <details className="mt-2 w-full text-left text-sm text-muted-foreground">
                  <summary className="cursor-pointer text-center">Detalhes técnicos</summary>
                  <p className="mt-2">
                    {requiredPermissions
                      ? `Esta rota exige ${requiredPermissions.map((p) => permissionLabels[p]).join(" ou ")}.`
                      : "Esta rota não tem permissão configurada, então ninguém consegue abri-la. Cadastre-a no mapa de rotas."}
                  </p>
                </details>
              </div>
            )}
          </main>
        </div>
      </div>
      {/* Só no layout autenticado: rotas públicas do cliente ficam sem faixa e sem SW */}
      <InstalarApp />
      {/* Os avisos ao cliente saem sozinhos, na hora (decisão do dono, 02/10/2026):
          enquanto alguém com whatsapp.reply está com o sistema aberto, a fila é
          esvaziada a cada 2 minutos. Fora do condicional de acesso de propósito. */}
      <DespachanteDeAvisos />
    </SidebarProvider>
  );
}
