import type { Clay, OutfitSlot, Piece } from "@connect/shared";

export const SLOTS: { slot: OutfitSlot; label: string }[] = [
  { slot: "head", label: "Cabeça" },
  { slot: "clothes", label: "Roupa" },
  { slot: "cape", label: "Capa" },
  { slot: "hand", label: "Na mão" },
  { slot: "shield", label: "Outra mão" },
];

export const PIECES: { [S in OutfitSlot]: Record<Piece<S>, string> } = {
  head: {
    louros: "Louros",
    "louros-ouro": "Louros de ouro",
    legionario: "Legionário",
    centuriao: "Centurião",
    tiara: "Tiara",
    coroa: "Coroa",
    chapeu: "Chapéu",
    oculos: "Óculos",
    asas: "Asinhas",
  },
  clothes: {
    toga: "Toga",
    "toga-vermelha": "Toga vermelha",
    "toga-roxa": "Toga roxa",
    tunica: "Túnica",
    armadura: "Armadura",
    "armadura-ouro": "Peitoral de ouro",
    "manto-vermelho": "Manto vermelho",
    "manto-roxo": "Manto roxo",
    "manto-azul": "Manto azul",
    bolsa: "Mensageiro",
  },
  cape: { vermelha: "Vermelha", roxa: "Roxa", azul: "Azul", arminho: "Imperador", asas: "Asas" },
  hand: {
    gladio: "Gládio",
    lanca: "Lança",
    estandarte: "Estandarte",
    pergaminho: "Pergaminho",
    livro: "Livro",
    pena: "Pena",
    lira: "Lira",
    corneta: "Corneta",
    ramo: "Ramo",
    tocha: "Tocha",
    calice: "Cálice",
    coruja: "Coruja",
  },
  shield: { parma: "Escudo redondo", scutum: "Escudo reto", uvas: "Uvas" },
};

export const COLOR: Record<Clay, string> = {
  mustard: "Amarelo",
  coral: "Coral",
  sage: "Verde",
  sky: "Azul",
  ember: "Areia",
  lilac: "Lilás",
  rose: "Rosa",
};
