import type { CharacterId } from "../assets/AssetLoader";
import type { CharacterOptions } from "./CharacterModel";

export interface Appearance extends CharacterOptions {
  readonly id: string;
  readonly name: string;
  readonly blurb: string;
  readonly character: CharacterId;
}

export const APPEARANCES: readonly Appearance[] = [
  { id: "sombra", name: "Sombra", blurb: "Passos de gato: a bruxa só nota bem de perto. Enxerga pouco no escuro.", character: "sombra" },
  { id: "raposa", name: "Raposa", blurb: "Ágil: corre mais e some nos esconderijos com facilidade.", character: "raposa" },
  { id: "escudeiro", name: "Escudeiro", blurb: "Armadura reluzente e pouca coragem: se algo cai, grita ou tropeça.", character: "escudeiro" },
  { id: "urso", name: "Urso", blurb: "Enxerga longe, até no escuro, mas é barulhento e esbarra em tudo.", character: "urso" },
  { id: "lua", name: "Lua", blurb: "Bruxa também: sente onde está a chave, e a dona da casa a sente.", character: "lua" },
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
