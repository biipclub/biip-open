import { Link } from "@tanstack/react-router";
import { GithubLogo, List, PencilSimple, SignOut } from "@phosphor-icons/react";
import { Avatar } from "../components/Avatar";
import { Popover } from "../components/Menu";
import { askLogin } from "../lib/gate";
import { useMe } from "../lib/queries";
import { Wordmark } from "../components/Wordmark";
import { ThemeButton } from "./Bar";
import { GITHUB } from "./nav";
import type { Modals } from "./Rail";

const ROW = "flex h-11 items-center gap-3 rounded-[12px] px-3 text-left hover:bg-fill";

/** Barra de cima, de ponta a ponta: menu + logo, a ilha no meio, tema e entrar na direita. */
export function TopBar({
  center,
  railed,
  expanded,
  onToggle,
  onOpen,
  onLogout,
}: {
  center: React.ReactNode;
  railed: boolean;
  expanded: boolean;
  onToggle: () => void;
  onOpen: (modal: Modals) => void;
  /** Sem ela (na call), não mostra o Sair. */
  onLogout?: () => void;
}) {
  const me = useMe();
  return (
    <header className="relative z-40 flex h-[calc(60px+env(safe-area-inset-top))] shrink-0 items-center gap-3 px-3 pt-[env(safe-area-inset-top)] text-chrome-text md:px-4">
      <div className="flex shrink-0 items-center gap-1">
        {railed && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls="desktop-navigation"
            aria-label={expanded ? "Recolher navegação" : "Expandir navegação"}
            title={expanded ? "Recolher navegação" : "Expandir navegação"}
            className="grid size-10 shrink-0 place-items-center rounded-[12px] hover:bg-chrome-hover"
          >
            <List size={24} weight="bold" />
          </button>
        )}
        <Link to="/" className="group grid h-10 place-items-center px-1.5" aria-label="biip club">
          <Wordmark />
        </Link>
      </div>

      {/* A ilha (o que está rolando agora) fica no meio da barra toda, não do espaço que sobra
          entre o logo e a busca (que têm larguras diferentes); no celular não sobra espaço pra isso,
          então lá ela centra no vão do meio. Cresce pra baixo quando abre. */}
      <div className="relative h-full min-w-0 flex-1 md:static">
        <div className="absolute top-[calc(56px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 md:top-[calc(40px+env(safe-area-inset-top))]">
          {center}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <ThemeButton />
        {!me?.onboarded && (
          <button
            type="button"
            onClick={() => askLogin()}
            className="ml-1 h-9 press rounded-[10px] bg-signal px-4 text-[14px] font-semibold text-signal-ink hover:brightness-105"
          >
            Entrar
          </button>
        )}
        {/* Com o menu do lado, a conta fica nele; no celular ela mora aqui. */}
        {!railed && me?.onboarded && (
          <Popover
            align="end"
            className="w-[200px] p-1.5"
            trigger={({ toggle, open }) => (
              <button type="button" onClick={toggle} aria-expanded={open} aria-label="sua conta" className="press rounded-full p-1">
                <Avatar user={me} size="sm" />
              </button>
            )}
          >
            {(close) => (
              <div className="grid text-[14px] font-medium">
                <button type="button" className={ROW} onClick={() => (close(), onOpen("profile"))}>
                  <PencilSimple className="size-[18px]" /> Editar perfil
                </button>
                <a href={GITHUB} target="_blank" rel="noreferrer" className={ROW} onClick={close}>
                  <GithubLogo className="size-[18px]" /> GitHub
                </a>
                {onLogout && (
                  <button type="button" className={ROW} onClick={() => (close(), onLogout())}>
                    <SignOut className="size-[18px]" /> Sair
                  </button>
                )}
              </div>
            )}
          </Popover>
        )}
      </div>
    </header>
  );
}
