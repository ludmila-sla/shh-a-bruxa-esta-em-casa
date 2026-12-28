import type { Scene } from "@babylonjs/core/scene";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { NEUTRAL_POSE, selectClip, stepWeights, type Clip, type PoseState } from "./Animation";

export const MODEL_YAW_OFFSET = 0;
const HEADWEAR = /Hat/;
const BLEND_RATE = 9;

export interface CharacterOptions {
  readonly scale?: number;
  readonly height?: number;
}

export interface CharacterView {
  readonly root: TransformNode;
  setVisible(visible: boolean): void;
  setPose(pose: PoseState): void;
  update(dt: number): void;
  playOnce(clip: Clip): void;
  dispose(): void;
}

let counter = 0;

/** Instancia um personagem GLB com animações misturadas por estado. */
export function spawnCharacter(scene: Scene, container: AssetContainer, options: CharacterOptions = {}): CharacterView {
  const id = `char${counter++}`;
  const entries = container.instantiateModelsToScene((name) => `${id}-${name}`, true);
  const root = new TransformNode(`${id}-root`, scene);
  for (const node of entries.rootNodes) (node as TransformNode).parent = root;
  const meshes: AbstractMesh[] = [];
  for (const node of entries.rootNodes) meshes.push(...node.getChildMeshes(false));
  for (const mesh of meshes) {
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    mesh.alwaysSelectAsActiveMesh = true;
  }

  let scale = options.scale ?? 1;
  if (options.height) {
    root.computeWorldMatrix(true);
    for (const mesh of meshes) mesh.computeWorldMatrix(true);
    const { min, max } = root.getHierarchyBoundingVectors(true, (mesh) => !HEADWEAR.test(mesh.name));
    const measured = max.y - min.y;
    if (measured > 0.01) scale *= options.height / measured;
  }
  root.scaling.setAll(scale);

  const groups = new Map<string, AnimationGroup>();
  for (const group of entries.animationGroups) {
    const short = group.name.replace(`${id}-`, "").split("|").pop() ?? group.name;
    groups.set(short, group);
    group.stop();
    group.setWeightForAllAnimatables(0);
    group.start(true, 1, group.from, group.to, false);
    group.setWeightForAllAnimatables(0);
  }

  let weights: Record<string, number> = {};
  for (const name of groups.keys()) weights[name] = 0;
  const idle = groups.has("Idle") ? "Idle" : (groups.keys().next().value as string | undefined);
  if (idle) weights[idle] = 1;
  let pose = NEUTRAL_POSE;
  let once: { clip: Clip; left: number } | null = null;

  const apply = (): void => {
    for (const [name, group] of groups) group.setWeightForAllAnimatables(weights[name] ?? 0);
  };
  apply();

  return {
    root,
    setVisible(visible) {
      root.setEnabled(visible);
    },
    setPose(next) {
      pose = next;
    },
    playOnce(clip) {
      once = { clip, left: 1.2 };
    },
    update(dt) {
      let target: string = selectClip(once ? { ...pose, reaction: once.clip } : pose);
      if (once) {
        once.left -= dt;
        if (once.left <= 0) once = null;
      }
      if (!groups.has(target)) target = idle ?? target;
      weights = stepWeights(weights, target, dt, BLEND_RATE);
      apply();
    },
    dispose() {
      for (const group of entries.animationGroups) group.dispose();
      for (const skeleton of entries.skeletons) skeleton.dispose();
      root.dispose(false, true);
    },
  };
}
