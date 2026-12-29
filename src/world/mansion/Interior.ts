import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Quaternion } from "@babylonjs/core/Maths/math.vector";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { DracoDecoder } from "@babylonjs/core/Meshes/Compression/dracoDecoder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import "@babylonjs/loaders/glTF/2.0";
import dracoWrapperUrl from "@babylonjs/core/assets/Draco/draco_wasm_wrapper_gltf.js?url";
import dracoBinaryUrl from "@babylonjs/core/assets/Draco/draco_decoder_gltf.wasm?url";
import dracoFallbackUrl from "@babylonjs/core/assets/Draco/draco_decoder_gltf.js?url";
import { MANSION, type MansionMaterial } from "./MansionData";
import facade from "./fachada.json";

/** O Blender usa Y para o fundo da casa; no jogo esse eixo é Z, com origem deslocada. */
const MODEL_Z = 24;
/** Luz de preenchimento só da casa: clareia sem gastar luz dinâmica nem acender o brilho. */
const FILL = new Color3(0.06, 0.05, 0.09);

export interface Interior {
  show(floors: readonly number[]): void;
}

type Specs = Readonly<Record<string, MansionMaterial>>;

function mansionLoader(scene: Scene, base: string, prefix: string, specs: Specs) {
  const absolute = (url: string): string => new URL(url, document.baseURI).href;
  DracoDecoder.DefaultConfiguration = {
    wasmUrl: absolute(dracoWrapperUrl),
    wasmBinaryUrl: absolute(dracoBinaryUrl),
    fallbackUrl: absolute(dracoFallbackUrl),
  };
  scene.ambientColor = Color3.White();
  const folder = `${base}assets/mansao/`;
  const textures = new Map<string, Texture>();
  const texture = (file: string): Texture => {
    let found = textures.get(file);
    if (!found) {
      found = new Texture(`${folder}tex/${file}.webp`, scene, false, false);
      textures.set(file, found);
    }
    return found;
  };
  const materials = new Map<string, StandardMaterial>();
  const material = (name: string, spec: MansionMaterial): StandardMaterial => {
    let found = materials.get(name);
    if (found) return found;
    found = new StandardMaterial(`${prefix}-${name}`, scene);
    found.diffuseColor = new Color3(...spec.cor);
    found.ambientColor = FILL;
    const gloss = 1 - spec.rug;
    found.specularColor = spec.metal > 0.5 ? new Color3(...spec.cor).scale(0.5) : new Color3(gloss, gloss, gloss).scale(0.25);
    found.specularPower = 8 + gloss * 120;
    if (spec.emissivo) found.emissiveColor = new Color3(...spec.emissivo).scale(Math.min(1, spec.forca ?? 1));
    if (spec.tex) {
      found.diffuseTexture = texture(`${spec.tex}_cor`);
      const bump = texture(`${spec.tex}_normal`);
      bump.level = spec.relevo ?? 1;
      found.bumpTexture = bump;
      found.invertNormalMapX = true;
    }
    materials.set(name, found);
    return found;
  };

  return async (file: string) => {
    const container = await LoadAssetContainerAsync(`${folder}${file}.glb`, scene);
    const root = container.meshes[0]!;
    root.rotationQuaternion = Quaternion.Identity();
    root.scaling.setAll(1);
    root.position.set(0, 0, MODEL_Z);
    const originals = new Set<Material>();
    for (const mesh of container.meshes.slice(1) as Mesh[]) {
      const original = mesh.material;
      if (!original) continue;
      originals.add(original);
      const spec = specs[original.name];
      if (spec) mesh.material = material(original.name, spec);
      mesh.sideOrientation = Material.ClockWiseSideOrientation;
      mesh.isPickable = false;
    }
    container.addAllToScene();
    for (const original of originals) original.dispose();
    root.computeWorldMatrix(true);
    for (const mesh of container.meshes) {
      mesh.computeWorldMatrix(true);
      mesh.freezeWorldMatrix();
    }
    return root;
  };
}

export async function loadInterior(scene: Scene, base: string = import.meta.env.BASE_URL): Promise<Interior> {
  const load = mansionLoader(scene, base, "casa", MANSION.materiais);
  const floors = await Promise.all(
    Object.entries(MANSION.andares).map(async ([name, data]) => ({ floor: data.floor, root: await load(name) })),
  );

  return {
    show(visible) {
      for (const { floor, root } of floors) {
        const wanted = visible.includes(floor);
        if (root.isEnabled(false) !== wanted) root.setEnabled(wanted);
      }
    },
  };
}

export interface Facade {
  setVisible(visible: boolean): void;
}

export async function loadFacade(scene: Scene, base: string = import.meta.env.BASE_URL): Promise<Facade> {
  const root = await mansionLoader(scene, base, "fachada", facade.materiais as unknown as Specs)("fachada");
  root.setEnabled(false);
  return {
    setVisible(visible) {
      root.setEnabled(visible);
    },
  };
}
