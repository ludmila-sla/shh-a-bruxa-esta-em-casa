import type { Scene } from "@babylonjs/core/scene";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import "@babylonjs/loaders/glTF/2.0";

export const CHARACTER_FILES = ["lua", "raposa", "sombra", "escudeiro", "urso", "bruxa"] as const;
export type CharacterId = (typeof CHARACTER_FILES)[number];
export const PACK_FILES = ["furniture", "halloween"] as const;
export type PackId = (typeof PACK_FILES)[number];

export interface AssetLibrary {
  readonly characters: Readonly<Record<CharacterId, AssetContainer>>;
  readonly packs: Readonly<Record<PackId, AssetContainer>>;
}

export interface LoadProgress {
  readonly loaded: number;
  readonly total: number;
}

export function modelUrl(name: string, base: string = import.meta.env.BASE_URL): string {
  return `${base}assets/models/${name}.glb`;
}

export async function loadAssets(scene: Scene, onProgress?: (progress: LoadProgress) => void): Promise<AssetLibrary> {
  const names = [...PACK_FILES, ...CHARACTER_FILES];
  let loaded = 0;
  const report = (): void => onProgress?.({ loaded, total: names.length });
  report();
  const entries = await Promise.all(
    names.map(async (name) => {
      const container = await LoadAssetContainerAsync(modelUrl(name), scene);
      loaded += 1;
      report();
      return [name, container] as const;
    }),
  );
  const byName = new Map<string, AssetContainer>(entries);
  const pick = <K extends string>(keys: readonly K[]): Record<K, AssetContainer> =>
    Object.fromEntries(keys.map((key) => [key, byName.get(key)!])) as Record<K, AssetContainer>;
  return { characters: pick(CHARACTER_FILES), packs: pick(PACK_FILES) };
}
