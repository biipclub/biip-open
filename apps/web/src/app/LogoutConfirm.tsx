import { SignOut } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "../components/Button";
import { Sheet } from "../components/Sheet";

/** Sair pede confirmação: devolve `ask` pro botão e o modal pra renderizar junto. */
export function useLogoutConfirm(logout: () => void) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const sheet = (
    <Sheet open={open} onClose={close} title="Sair da sua conta?" subtitle="Pra voltar é só pedir outro código no seu email." width={400}>
      <div className="grid gap-2">
        <Button
          tone="danger"
          size="lg"
          wide
          icon={SignOut}
          autoFocus
          onClick={() => {
            close();
            logout();
          }}
        >
          Sair
        </Button>
        <Button tone="plain" size="lg" wide onClick={close}>
          Cancelar
        </Button>
      </div>
    </Sheet>
  );
  return { ask: () => setOpen(true), sheet };
}
