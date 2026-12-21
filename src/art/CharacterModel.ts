import type { Scene } from "@babylonjs/core/scene";
import type { AssetContainer } from "@babylonjs/core/assetContainer";
import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { NEUTRAL_POSE, selectClip, stepWeights, type Clip, type PoseState } from "./Animation";

export const MODEL_YAW_OFFSET = 0;
const HELD_ITEMS = /^(Spellbook|Spellbook_open|1H_Wand|2H_Staff)$/;
const BLEND_RATE = 9;

export interface CharacterOptions {
  readonly tint?: readonly [number, number, number];
  readonly scale?: number;
  readonly height?: number;
  readonly accessories?: "witch" | "none";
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
    if (HELD_ITEMS.test(mesh.name.replace(`${id}-`, "")) || HELD_ITEMS.test(mesh.parent?.name.replace(`${id}-`, "") ?? "")) mesh.setEnabled(false);
    if (options.tint && mesh.material instanceof PBRMaterial) {
      mesh.material.albedoColor = new Color3(options.tint[0], options.tint[1], options.tint[2]);
    }
  }

  let scale = options.scale ?? 1;
  if (options.height) {
    root.computeWorldMatrix(true);
    for (const mesh of meshes) mesh.computeWorldMatrix(true);
    const { min, max } = root.getHierarchyBoundingVectors(true, (mesh) => mesh.isEnabled());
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

  if (options.accessories === "witch") addWitchAccessories(scene, root, id);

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

function addWitchAccessories(scene: Scene, root: TransformNode, id: string): void {
  const hat = root.getChildTransformNodes(false).find((n) => n.name.endsWith("Mage_Hat"));
  const rose = new StandardMaterial(`${id}-rose`, scene);
  rose.diffuseColor = new Color3(0.8, 0.1, 0.25);
  rose.emissiveColor = new Color3(0.25, 0.02, 0.06);
  for (let i = 0; i < 3; i++) {
    const flower = MeshBuilder.CreateSphere(`${id}-rose${i}`, { diameter: 0.14, segments: 5 }, scene);
    flower.material = rose;
    flower.isPickable = false;
    flower.parent = hat ?? root;
    flower.position.set(Math.cos(i * 2.1) * 0.32, 0.18 + (hat ? 0 : 1.75), Math.sin(i * 2.1) * 0.32);
  }
  const hand = root.getChildTransformNodes(false).find((n) => n.name.endsWith("handslot.r"));
  const wood = new StandardMaterial(`${id}-broom`, scene);
  wood.diffuseColor = new Color3(0.35, 0.22, 0.1);
  const handle = MeshBuilder.CreateCylinder(`${id}-broom-handle`, { height: 1.7, diameter: 0.05, tessellation: 6 }, scene);
  handle.material = wood;
  handle.isPickable = false;
  const bristles = MeshBuilder.CreateCylinder(`${id}-broom-bristles`, { height: 0.4, diameterTop: 0.05, diameterBottom: 0.3, tessellation: 7 }, scene);
  bristles.material = wood;
  bristles.isPickable = false;
  bristles.parent = handle;
  bristles.position.y = -0.95;
  handle.parent = hand ?? root;
  handle.position.y = hand ? 0.2 : 0.9;
  handle.position.x = hand ? 0 : 0.5;
}
