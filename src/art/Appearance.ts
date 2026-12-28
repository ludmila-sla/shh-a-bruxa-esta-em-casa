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
  { id: "sombra", name: "Sombra", blurb: "Capuz escuro e passos de gato. Some em qualquer canto.", character: "sombra" },
  { id: "raposa", name: "Raposa", blurb: "Esperta e ágil. Sempre acha o caminho mais curto.", character: "raposa" },
  { id: "escudeiro", name: "Escudeiro", blurb: "Armadura reluzente e coragem de sobra. Passos mais silenciosos.", character: "escudeiro", quiet: true },
  { id: "urso", name: "Urso", blurb: "Grandalhão de coração mole. Tenta não fazer barulho.", character: "urso" },
  { id: "lua", name: "Lua", blurb: "Estudiosa dos mistérios da casa, de vestido verde e chapéu pontudo.", character: "lua" },
];

export const WITCH_APPEARANCE: Appearance = {
  id: "bruxa",
  name: "Bruxa",
  blurb: "A dona da casa.",
  character: "bruxa",
};

export function appearanceFor(id: string): number {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % APPEARANCES.length;
}
