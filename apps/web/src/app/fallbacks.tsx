import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "../components/Button";
import { Empty } from "../components/Empty";
import { useGo } from "../components/Href";
import { isStaleChunk, reloadForNewBuild } from "../lib/stale";

export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const go = useGo();
  const stale = isStaleChunk(error);
  // Saiu versão nova enquanto a aba estava aberta: recarrega sozinho pra pegar os arquivos novos.
  const [reloading] = useState(() => stale && reloadForNewBuild());
  if (reloading) return null;
  return (
    <main className="grid min-h-[60svh] place-items-center p-6 text-text">
      <Empty
        pose="thinking"
        title={
          stale ? "saiu uma versão nova do biip. recarrega a página pra continuar." : (error as Error)?.message || "algo deu errado aqui."
        }
      >
        <span className="flex gap-2">
          <Button tone="primary" onClick={() => (stale ? location.reload() : router.invalidate())}>
            tentar de novo
          </Button>
          <Button tone="plain" onClick={() => go("/arena")}>
            ir pro início
          </Button>
        </span>
      </Empty>
    </main>
  );
}
