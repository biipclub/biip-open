import { Broadcast, CassetteTape, GearSix, type Icon } from "@phosphor-icons/react";

interface Place {
  href: string;
  label: string;
  icon: Icon;
  match: (path: string) => boolean;
  /** Visitante sem conta pode abrir; nas outras o clique leva pra tela de entrar. */
  open?: boolean;
  /** Só aparece pra administração. */
  admin?: boolean;
}

export const PLACES: Place[] = [
  { href: "/", label: "Ao vivo", icon: Broadcast, open: true, match: (p) => p === "/" || p.startsWith("/sala/") },
  { href: "/gravacoes", label: "Gravações", icon: CassetteTape, match: (p) => p.startsWith("/gravacoes") },
  { href: "/admin", label: "Administrar", icon: GearSix, admin: true, match: (p) => p.startsWith("/admin") },
];

/** O biip é aberto: qualquer um pode ver o código e contribuir. */
export const GITHUB = "https://github.com/biipclub/biip-open";
