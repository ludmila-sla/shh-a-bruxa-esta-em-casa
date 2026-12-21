import { Color3 } from "@babylonjs/core/Maths/math.color";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Scene } from "@babylonjs/core/scene";

export const PALETTE = {
  wine: "#6b1428",
  wineDark: "#3d0c1a",
  lace: "#c2506a",
  skin: "#e8c4a0",
  hair: "#6a4325",
  hat: "#4a1a38",
  gold: "#c9a24a",
  woodDark: "#2e1a10",
  woodMid: "#5a3820",
  straw: "#b08a4a",
  pumpkin: "#c4500f",
  stem: "#4a5a22",
  cloak: "#2a3a63",
  cloakTrim: "#8aa0d8",
  fog: "#0d0a17",
  moon: "#a9c4ff",
  candle: "#ffb347",
} as const;

export interface MaterialOptions {
  readonly emissive?: string;
  readonly emissiveScale?: number;
  readonly specular?: number;
}

export function color(hex: string): Color3 {
  return Color3.FromHexString(hex);
}

export function makeMaterial(scene: Scene, name: string, hex: string, options: MaterialOptions = {}): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = color(hex);
  const specular = options.specular ?? 0.08;
  material.specularColor = new Color3(specular, specular, specular);
  if (options.emissive) material.emissiveColor = color(options.emissive).scale(options.emissiveScale ?? 1);
  return material;
}
