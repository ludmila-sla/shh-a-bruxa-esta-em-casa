import type { Scene } from "@babylonjs/core/scene";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { CreateScreenshotUsingRenderTargetAsync } from "@babylonjs/core/Misc/screenshotTools";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { spawnCharacter } from "./CharacterModel";
import type { Appearance } from "./Appearance";

const LAYER = 0x10000000;
const STAGE_Y = -500;
const SIZE = { width: 240, height: 300 };
const FRAME_MS = 80;

const nextFrame = (scene: Scene): Promise<void> => new Promise((resolve) => scene.onAfterRenderObservable.addOnce(() => resolve()));

/** Gera uma miniatura por aparência, renderizando cada personagem fora da área de jogo. Falhas viram null. */
export async function renderThumbnails(
  scene: Scene,
  looks: readonly Appearance[],
  containers: Readonly<Record<string, AssetContainer>>,
): Promise<(string | null)[]> {
  const engine = scene.getEngine();
  const camera = new FreeCamera("thumb-camera", new Vector3(0, STAGE_Y + 1, 3.1), scene);
  camera.setTarget(new Vector3(0, STAGE_Y + 0.95, 0));
  camera.layerMask = LAYER;
  const light = new HemisphericLight("thumb-light", new Vector3(0.3, 0.6, 1), scene);
  light.intensity = 2;
  light.renderPriority = 1;
  const result: (string | null)[] = [];
  for (const look of looks) {
    const container = containers[look.character];
    if (!container) {
      result.push(null);
      continue;
    }
    let view: ReturnType<typeof spawnCharacter> | null = null;
    try {
      view = spawnCharacter(scene, container, { ...look, height: 1.8 });
      view.root.position.set(0, STAGE_Y, 0);
      const meshes: AbstractMesh[] = view.root.getChildMeshes(false);
      for (const mesh of meshes) mesh.layerMask = LAYER;
      light.includedOnlyMeshes = meshes;
      view.update(0);
      await nextFrame(scene);
      await new Promise((resolve) => setTimeout(resolve, FRAME_MS));
      result.push(await CreateScreenshotUsingRenderTargetAsync(engine, camera, SIZE, "image/png", 1, true, undefined, false, false, true));
    } catch (error) {
      console.warn("Miniatura indisponível", look.id, error);
      result.push(null);
    } finally {
      view?.dispose();
    }
  }
  light.dispose();
  camera.dispose();
  return result;
}
