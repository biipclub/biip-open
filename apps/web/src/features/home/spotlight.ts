import { ChartLineUp, type Icon } from "@phosphor-icons/react";
import type { Framing } from "../../components/PresenceSticker";
import "./spotlight.css";

/** O que cada encontro em destaque mostra além do cadastro: foto recortada do convidado e um texto mais curto. */
export const SPOTLIGHT: Record<
  string,
  {
    photo?: string;
    avatar?: string;
    guest?: string;
    face?: { x: number; y: number; zoom: number };
    eyebrow?: string;
    headline?: string;
    blurb?: string;
    instagram?: { handle: string; note?: string }[];
    works?: { role: string; name: string; site?: string; logo?: string; icon?: Icon }[];
    sticker?: { guest: string; color: string; framing: Framing };
    rays?: [string, string];
    glow?: boolean;
    /** Selo ao lado do título, recado à mão e texto do card da call (padrão: o do convidado). */
    tag?: string;
    note?: string;
    call?: string;
    /** Imagem pequena (o biipo) em vez da foto recortada do convidado: fica inteira no meio dos raios. */
    mascot?: boolean;
  }
> = {
  e_tersaas: {
    photo: "/biipo/waving.webp",
    avatar: "/biipo/logo-64.png",
    guest: "o club inteiro",
    eyebrow: "Terça de SaaS",
    headline: "Mostra o que você está construindo",
    blurb: "O club inteiro na mesma sala: pitch do seu projeto, feedback de outros founders e quadro de ideias.",
    tag: "toda terça",
    note: "a comunidade, ao vivo",
    call: "Pede tua vaga no palco ou só vem assistir. É só entrar com a sua conta.",
    mascot: true,
  },
  e_c36592cd0ecf43: {
    photo: "/convidados/richard-designer.webp",
    avatar: "/convidados/richard-designer-avatar.webp",
    guest: "Richard Designer",
    rays: ["#c9b6f7", "#6f8dff"],
    sticker: { guest: "Richard Designer", color: "#c9b6f7", framing: { x: -2.02, y: -1.1, w: 4.2 } },
    eyebrow: "Quinta Convida",
    headline: "Os erros do seu onboarding",
  },
  e_d0b28c9a6f4f00: {
    photo: "/convidados/jonny-viccari.webp",
    guest: "Jonny Viccari",
    avatar: "/convidados/jonny-viccari-avatar.webp",
    rays: ["#f0c35a", "#e8833a"],
    sticker: { guest: "Jonny Viccari", color: "#f0b43c", framing: { x: -0.91, y: -0.85, w: 2.4 } },
    instagram: [{ handle: "jonnyviccari" }, { handle: "esquivafalando", note: "também é dele" }],
    eyebrow: "Quinta Convida",
    headline: "Transforme views do YouTube em vendas",
    blurb: "Jonny Viccari mostra como crescer no YouTube com marketing orgânico e usar suas views pra vender o seu produto.",
  },
  e_c79562a8761dda: {
    photo: "/convidados/luis-hoshina.webp",
    avatar: "/convidados/luis-hoshina-avatar.webp",
    guest: "Luis Eduardo Hoshina",
    rays: ["#7dffa8", "#16c95a"],
    glow: false,
    works: [
      { role: "dono da", name: "varrida.com", site: "https://varrida.com", logo: "/convidados/varrida.webp" },
      { role: "sênior em", name: "Growth, SEO e GEO", icon: ChartLineUp },
    ],
    sticker: { guest: "Luis Hoshina", color: "#2fe06a", framing: { x: -1.74, y: -1.18, w: 3.2 } },
    eyebrow: "Quinta Convida",
    headline: "Faça o Google e o GPT venderem por você",
    blurb:
      "Luis Eduardo Hoshina mostra como crescer suas vendas orgânicas com Growth e SEO, e como usar GEO e AEO pro ChatGPT conhecer a sua marca.",
  },
  e_watanashi_ui: {
    photo: "/convidados/watanashi.webp",
    avatar: "/convidados/watanashi-avatar.webp",
    guest: "Watanashi",
    rays: ["#ffb86b", "#ff5f8f"],
    glow: false,
    works: [
      { role: "criador do", name: "biip club", site: "https://biip.club", logo: "/biipo/logo-64.png" },
      { role: "criador do", name: "myui.club", site: "https://www.myui.club", logo: "/marcas/myui.svg" },
      { role: "criador do", name: "Forky", site: "https://useforky.lol", logo: "/marcas/forky.webp" },
    ],
    sticker: { guest: "Watanashi", color: "#ff8a7a", framing: { x: -1.1, y: -0.88, w: 2.8 } },
    eyebrow: "Quinta Convida",
    headline: "Como construir sua UI com IA sem ter cara de AI Slop",
    blurb:
      "Watanashi, criador do biip club e do myui.club, mostra como usar IA pra construir interface com cara de produto de verdade: referência, sistema, motion e o olho que separa design bom de AI slop.",
    note: "o dono da casa, ao vivo",
  },
};
