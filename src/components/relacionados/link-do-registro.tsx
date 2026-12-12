import type { ReactNode, SyntheticEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { getRoutePermissions } from "@/lib/permissions";
import { cn } from "@/lib/utils";

/**
 * O número da OS, do orçamento ou o nome do cliente como link para a ficha, nas listas. Sem id, ou sem permissão na
 * tela de destino (a mesma regra do menu), sai só o texto, como era antes.
 */

const CAMINHO = { os: "/os", orcamento: "/orcamentos", cliente: "/clientes" } as const;
const ROTA = { os: "/os/$id", orcamento: "/orcamentos/$id", cliente: "/clientes/$id" } as const;

/** Há linhas que são elas mesmas um botão: o toque no link não pode também selecionar a linha. */
const soNoLink = (e: SyntheticEvent) => e.stopPropagation();

export function LinkDoRegistro({
  tipo,
  id,
  className,
  children,
}: {
  tipo: keyof typeof CAMINHO;
  id: string | null | undefined;
  className?: string;
  children: ReactNode;
}) {
  const { hasPermission } = useAuth();
  if (!id || !(getRoutePermissions(CAMINHO[tipo]) ?? []).some(hasPermission)) return <>{children}</>;
  return (
    <Link
      to={ROTA[tipo]}
      params={{ id }}
      onClick={soNoLink}
      onKeyDown={soNoLink}
      className={cn(
        "inline-flex min-h-11 items-center rounded text-base font-medium text-foreground underline underline-offset-4",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {children}
    </Link>
  );
}
