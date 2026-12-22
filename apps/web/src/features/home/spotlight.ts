import type { Framing } from "../../components/PresenceSticker";

interface Spotlight {
  photo: string;
  series: string;
  guest: string;
  color: string;
  framing: Framing;
}

export const SPOTLIGHT: Record<string, Spotlight> = {
  e_c36592cd0ecf43: {
    photo: "/convidados/richard-designer.webp",
    series: "Quinta Convida",
    guest: "Richard Designer",
    color: "#c9b6f7",
    framing: { x: -2.02, y: -1.1, w: 4.2 },
  },
  e_d0b28c9a6f4f00: {
    photo: "/convidados/jonny-viccari.webp",
    series: "Quinta Convida",
    guest: "Jonny Viccari",
    color: "#f0b43c",
    framing: { x: -0.91, y: -0.85, w: 2.4 },
  },
  e_c79562a8761dda: {
    photo: "/convidados/luis-hoshina.webp",
    series: "Quinta Convida",
    guest: "Luis Hoshina",
    color: "#2fe06a",
    framing: { x: -1.74, y: -1.18, w: 3.2 },
  },
  e_watanashi_ui: {
    photo: "/convidados/watanashi.webp",
    series: "Quinta Convida",
    guest: "Watanashi",
    color: "#ff8a7a",
    framing: { x: -1.1, y: -0.88, w: 2.8 },
  },
};
