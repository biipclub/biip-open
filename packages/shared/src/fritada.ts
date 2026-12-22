export type FritadaLevel = "fácil" | "médio" | "difícil";

export interface FritadaChallenge {
  id: string;
  title: string;
  points: number;
  level: FritadaLevel;
  brief: string;
  hint: string;
}

export const FRITADA_CHALLENGES: FritadaChallenge[] = [
  {
    id: "selo",
    title: "Selo escondido",
    points: 100,
    level: "fácil",
    brief: "Tem um selo com a sua flag nessa página. Ele não aparece na tela.",
    hint: "Inspecionar elemento ainda é a ferramenta mais subestimada. E o selo vem embrulhado.",
  },
  {
    id: "recon",
    title: "Fala demais",
    points: 150,
    level: "fácil",
    brief: "A API da arena responde mais do que mostra no corpo.",
    hint: "Abre a aba Network e olha a resposta inteira, não só o JSON.",
  },
  {
    id: "cofre",
    title: "Porta dos fundos",
    points: 200,
    level: "médio",
    brief: "O cofre fica em /api/public/fritada/cofre. Com GET ele não abre.",
    hint: "Pergunte pra porta quais métodos ela aceita.",
  },
  {
    id: "ingresso",
    title: "Ingresso alheio",
    points: 250,
    level: "médio",
    brief: "Seu ingresso mora em /api/public/fritada/ingressos/{número}. A organização chegou antes de todo mundo.",
    hint: "Quem chega primeiro pega o menor número.",
  },
  {
    id: "cracha",
    title: "Crachá falso",
    points: 300,
    level: "médio",
    brief: "O camarim (/api/public/fritada/camarim) só deixa a staff entrar. Quem confere o crachá é o próprio crachá.",
    hint: "Cookie é só texto. Base64 também.",
  },
  {
    id: "porteiro",
    title: "Porteiro distraído",
    points: 400,
    level: "difícil",
    brief: "POST /api/public/fritada/porteiro com { usuario, senha }. Ele monta a consulta com o que você digita.",
    hint: "Clássico é clássico porque funciona. É simulado: nada ali toca banco de verdade.",
  },
];

export const FRITADA_TOTAL = FRITADA_CHALLENGES.reduce((sum, c) => sum + c.points, 0);

export const FRITADA_FOCUS = ["landing", "produto", "preço", "onboarding", "copy", "tudo"] as const;
export type FritadaFocus = (typeof FRITADA_FOCUS)[number];

export const FRITADA_SKILLS = ["web", "api", "mobile", "cloud", "recon", "reversing"] as const;
export type FritadaSkill = (typeof FRITADA_SKILLS)[number];

export interface FritadaHacker {
  handle: string;
  seat: number;
  score: number;
  solved: string[];
}

export interface FritadaRow {
  handle: string;
  score: number;
  solves: number;
}

export interface FritadaState {
  startsAt: number;
  projects: number;
  hackers: number;
  board: FritadaRow[];
  me: FritadaHacker | null;
  selo: string | null;
}

export interface FritadaTicket {
  position: number;
  startsAt: number;
  project: string;
  url: string;
  heat: number;
}
