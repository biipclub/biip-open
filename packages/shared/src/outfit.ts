/** O que dá pra vestir no castelinho. A API só guarda o que está aqui. */
export const WARDROBE = {
  head: ["louros", "louros-ouro", "legionario", "centuriao", "tiara", "coroa", "chapeu", "oculos", "asas"],
  clothes: [
    "toga",
    "toga-vermelha",
    "toga-roxa",
    "tunica",
    "armadura",
    "armadura-ouro",
    "manto-vermelho",
    "manto-roxo",
    "manto-azul",
    "bolsa",
  ],
  cape: ["vermelha", "roxa", "azul", "arminho", "asas"],
  hand: ["gladio", "lanca", "estandarte", "pergaminho", "livro", "pena", "lira", "corneta", "ramo", "tocha", "calice", "coruja"],
  shield: ["parma", "scutum", "uvas"],
} as const;

export type OutfitSlot = keyof typeof WARDROBE;
export type Piece<S extends OutfitSlot> = (typeof WARDROBE)[S][number];

export type Outfit = { [S in OutfitSlot]?: Piece<S> };

/** O castelinho sem nada. */
export const BARE: Outfit = {};

/** Lê um personagem de fora: peça que não existe (ou saiu do guarda-roupa) cai fora. `null` se nem é um personagem. */
export function readOutfit(v: unknown): Outfit | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const raw = v as Record<string, unknown>;
  return Object.fromEntries(
    (Object.keys(WARDROBE) as OutfitSlot[]).flatMap((slot) =>
      (WARDROBE[slot] as readonly unknown[]).includes(raw[slot]) ? [[slot, raw[slot]]] : [],
    ),
  );
}
