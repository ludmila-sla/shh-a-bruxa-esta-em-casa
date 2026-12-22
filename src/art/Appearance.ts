import type { CharacterId } from "../assets/AssetLoader";
import type { CharacterOptions } from "./CharacterModel";

export interface Appearance extends CharacterOptions {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  readonly character: CharacterId;
  /** Passos um nível mais baixos no ruído (andar vira agachado, correr vira andar). */
  readonly quiet?: boolean;
}

export const APPEARANCES: readonly Appearance[] = [
  { id: "sombra", name: "Sombra", blurb: "Capuz escuro e passos de gato. Some em qualquer canto.", character: "rogue_hooded" },
  { id: "raposa", name: "Raposa", blurb: "Esperta e ágil. Sempre acha o caminho mais curto.", character: "rogue" },
  { id: "escudeiro", name: "Escudeiro", blurb: "Armadura reluzente e coragem de sobra. Passos mais silenciosos.", character: "knight", quiet: true },
  { id: "urso", name: "Urso", blurb: "Grandalhão de coração mole. Tenta não fazer barulho.", character: "barbarian" },
  { id: "lua", name: "Lua", blurb: "Estudiosa dos mistérios da casa, com capa azul-esverdeada.", character: "mage", tint: [0.55, 1, 0.95] },
];

export const WITCH_APPEARANCE: Appearance = {
  id: "bruxa",
  name: "Bruxa",
  blurb: "A dona da casa.",
  character: "mage",
  tint: [0.95, 0.35, 0.6],
  accessories: "witch",
};

export function appearanceFor(id: string): number {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % APPEARANCES.length;
}
