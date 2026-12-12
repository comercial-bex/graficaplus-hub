import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Diz que a lista chegou filtrada por um link, e dá a saída para ver tudo. */
export function AvisoDoLink({ children, onVerTudo }: { children: ReactNode; onVerTudo: () => void }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted p-3 text-base text-foreground"
    >
      <span>{children}</span>
      <Button variant="outline" className="min-h-11" onClick={onVerTudo}>
        Ver tudo
      </Button>
    </div>
  );
}
