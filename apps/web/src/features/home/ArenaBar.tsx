import { Crown, GithubLogo, SignOut, User } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useLogoutConfirm } from "../../app/LogoutConfirm";
import { useGo } from "../../components/Href";
import { Avatar } from "../../components/Avatar";
import { PixelButton } from "../../components/PixelButton";
import { first } from "../../lib/format";
import { useLogout, useMe } from "../../lib/queries";
import { Profile } from "../profile/Profile";
import { CREAM, INK, PIXEL_FONT, pixelEdge } from "../start/pixel";

/** Contorno pra marca se ler em cima do céu e da pedra. */
const pixelText = ["2px 0", "-2px 0", "0 2px", "0 -2px"].map((at) => `${at} 0 ${INK}`).join(", ");

/** O biip é aberto: qualquer um pode ver o código e contribuir. */
const GITHUB = "https://github.com/biipclub/biip-open";

/** O topo da arena: a marca, o GitHub, a administração (só pro admin) e a conta. */
export function ArenaBar() {
  const go = useGo();
  const admin = useMe()?.role === "admin";
  return (
    <header className="flex items-center justify-between gap-3">
      <Link
        to="/"
        aria-label="biip.club, voltar pra entrada"
        className="text-[26px] leading-none font-bold sm:text-[32px]"
        style={{ fontFamily: PIXEL_FONT, color: CREAM, textShadow: `${pixelText}, 0 5px 0 ${INK}` }}
      >
        biip.club
      </Link>
      <nav aria-label="principal" className="flex items-center gap-4">
        <PixelButton icon={GithubLogo} href={GITHUB} className="max-sm:px-3">
          <span className="max-sm:sr-only">GitHub</span>
        </PixelButton>
        {admin && (
          <PixelButton icon={Crown} onClick={() => go("/admin")} className="max-sm:px-3">
            <span className="max-sm:sr-only">Administrar</span>
          </PixelButton>
        )}
        <Account />
      </nav>
    </header>
  );
}

function Account() {
  const me = useMe();
  const leave = useLogoutConfirm(useLogout());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (!me) return null;
  return (
    <div ref={box} className="relative">
      <PixelButton aria-expanded={open} aria-label={`Sua conta, ${me.name}`} onClick={() => setOpen(!open)} className="max-sm:px-2">
        <Avatar user={me} size="sm" />
        <span className="max-w-[120px] truncate max-sm:hidden">{first(me.name)}</span>
      </PixelButton>
      {open && (
        <div
          className="absolute top-[calc(100%+16px)] right-0 z-20 grid w-[272px] gap-4 p-4"
          style={{ background: CREAM, color: INK, boxShadow: pixelEdge() }}
        >
          <span className="flex items-center gap-3">
            <Avatar user={me} size="lg" />
            <span className="grid min-w-0">
              <b className="truncate text-[15px] font-bold">{me.name}</b>
              <span className="truncate text-[13px] font-medium">{me.email}</span>
            </span>
          </span>
          <PixelButton
            size="sm"
            icon={User}
            onClick={() => {
              setOpen(false);
              setEditing(true);
            }}
          >
            Editar perfil
          </PixelButton>
          <PixelButton
            size="sm"
            tone="wine"
            icon={SignOut}
            onClick={() => {
              setOpen(false);
              leave.ask();
            }}
          >
            Sair
          </PixelButton>
        </div>
      )}
      {editing && <Profile me={me} onClose={() => setEditing(false)} />}
      {leave.sheet}
    </div>
  );
}
