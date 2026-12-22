import { Link } from "@tanstack/react-router";
import { Children, Fragment, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { useLogoutConfirm } from "../app/LogoutConfirm";
import { WhatsApp } from "../features/home/WhatsApp";
import { Profile } from "../features/profile/Profile";
import { first } from "../lib/format";
import { usePrefs } from "../lib/prefs";
import { resolveTheme, setTheme } from "../lib/theme";
import { useLogout, useMe } from "../lib/queries";
import { useTitle } from "../lib/useTitle";
import { Castle } from "./Castle";
import { Notes } from "./Island";

/** O biip é aberto: qualquer um pode ver o código e contribuir. */
const GITHUB = "https://github.com/biipclub/biip-open";

const NAV = "hover:underline aria-[current=page]:underline pointer-coarse:py-1.5";

/** Itens numa linha, separados por barra. Pula os vazios. */
export function Pipes({ children }: { children: ReactNode }) {
  return Children.toArray(children).map((child, i) => (
    <Fragment key={i}>
      {i > 0 && <span aria-hidden> | </span>}
      {child}
    </Fragment>
  ));
}

/** Ação que parece link. */
export function TextButton({ className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`hover:underline disabled:no-underline disabled:opacity-60 pointer-coarse:py-1.5 ${className}`}
      {...rest}
    />
  );
}

/** Troca entre claro e escuro. O nome é o tema pra onde vai; a escolha fica guardada no navegador. */
export function ThemeButton() {
  const next = resolveTheme(usePrefs().theme) === "dark" ? "light" : "dark";
  const name = next === "dark" ? "escuro" : "claro";
  return (
    <TextButton onClick={() => setTheme(next)} aria-label={`mudar pro tema ${name}`}>
      {name}
    </TextButton>
  );
}

/** A faixa amarela do topo: a marca, as páginas e a conta. */
export function TopLine() {
  const me = useMe();
  const leave = useLogoutConfirm(useLogout());
  const [open, setOpen] = useState<"group" | "profile" | null>(null);
  const close = () => setOpen(null);
  return (
    <header className="flex flex-wrap items-center gap-x-2 bg-accent px-1 py-0.5 text-[13px] leading-6 text-black">
      <Link to="/" aria-label="biip.club, início" className="flex items-center gap-1.5 font-bold">
        <Castle className="size-5 shrink-0" />
        biip.club
      </Link>
      <nav aria-label="principal" className="max-sm:order-last max-sm:w-full">
        <Pipes>
          <Link to="/" activeOptions={{ exact: true }} className={NAV}>
            call
          </Link>
          <Link to="/gravacoes" className={NAV}>
            gravações
          </Link>
          {me && (
            <TextButton onClick={() => setOpen("group")} className={NAV}>
              grupo
            </TextButton>
          )}
          <a href={GITHUB} target="_blank" rel="noreferrer" className={NAV}>
            github
          </a>
          {me?.role === "admin" && (
            <Link to="/admin" className={NAV}>
              administrar
            </Link>
          )}
        </Pipes>
      </nav>
      <span className="ml-auto pr-1">
        {me?.onboarded ? (
          <Pipes>
            <ThemeButton />
            <TextButton onClick={() => setOpen("profile")} aria-label={`Editar perfil de ${me.name}`}>
              {first(me.name)}
            </TextButton>
            <TextButton onClick={leave.ask}>sair</TextButton>
          </Pipes>
        ) : (
          <Pipes>
            <ThemeButton />
            <Link to="/entrar" className={NAV}>
              entrar
            </Link>
          </Pipes>
        )}
      </span>
      {open === "group" && <WhatsApp onClose={close} />}
      {open === "profile" && me && <Profile me={me} onClose={close} />}
      {leave.sheet}
    </header>
  );
}

/** Toda página fora da call: a coluna bege no meio do branco, com o topo e o rodapé. */
export function HnPage({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="mx-auto min-h-svh sm:w-[85%] sm:max-w-[1200px] sm:py-2">
      <div className="bg-canvas">
        <TopLine />
        <main className="min-h-[50svh] px-2 py-3">{children}</main>
        <footer className="border-t-2 border-accent px-2 py-4 text-center text-[11px] text-mute">
          <Pipes>
            <Link to="/" className="hover:underline">
              call
            </Link>
            <Link to="/gravacoes" className="hover:underline">
              gravações
            </Link>
            <a href={GITHUB} target="_blank" rel="noreferrer" className="hover:underline">
              código aberto
            </a>
          </Pipes>
        </footer>
      </div>
      {title && <Titled title={title} />}
      <Notes />
    </div>
  );
}

function Titled({ title }: { title: string }) {
  useTitle(title);
  return null;
}

/** Uma linha da lista: número, seta, título e o cinza embaixo. `link` recebe o título e devolve o link pronto. */
export function Item({
  n,
  link,
  aside,
  text,
  children,
}: {
  n: number;
  link: (inside: ReactNode) => ReactNode;
  aside?: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[26px_minmax(0,1fr)] gap-x-1 pb-2 leading-snug">
      <span aria-hidden className="text-right text-mute tabular">
        {n}.
      </span>
      <div className="min-w-0">
        <p className="text-[14px] wrap-anywhere">
          {link(
            <span aria-hidden className="mr-1 text-[9px] text-[#828282]">
              ▲
            </span>,
          )}
          {aside && <span className="text-[11px] text-mute"> ({aside})</span>}
        </p>
        {text && <p className="max-w-[80ch] pt-0.5 text-[12px]">{text}</p>}
        <p className="text-[11px] text-mute">{children}</p>
      </div>
    </li>
  );
}
