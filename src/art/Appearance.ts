import type { CharacterId } from "../assets/AssetLoader";
import type { CharacterOptions } from "./CharacterModel";

export interface Appearance extends CharacterOptions {
  readonly character: CharacterId;
}

export const APPEARANCES: readonly Appearance[] = [
  { character: "rogue_hooded" },
  { character: "rogue" },
  { character: "knight" },
  { character: "barbarian" },
  { character: "mage", tint: [0.55, 1, 0.95] },
];

export const WITCH_APPEARANCE: Appearance = { character: "mage", tint: [0.95, 0.35, 0.6], accessories: "witch" };

export function appearanceFor(id: string): number {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % APPEARANCES.length;
}
