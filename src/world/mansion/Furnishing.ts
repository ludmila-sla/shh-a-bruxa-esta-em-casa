import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import "@babylonjs/core/Meshes/instancedMesh";
import { HidingSpot } from "../HidingSpot";
import { FLOOR_HEIGHT, HIDING_SPOTS, KEY_SPOTS, PROPS, type HideSpec, type PropSpec } from "./Layout";
import { MANSION, furnitureCollider } from "./MansionData";

const MAX_LAMP_HEIGHT = 2;

export interface LampPoint {
  readonly floor: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface HideEntry {
  readonly spec: HideSpec;
  readonly spot: HidingSpot;
  readonly floor: number;
}

export interface PropEntry {
  readonly spec: PropSpec;
  readonly node: TransformNode;
  readonly home: { x: number; y: number; z: number };
}

export interface KeyItem {
  readonly node: TransformNode;
  readonly floor: number;
  readonly x: number;
  readonly z: number;
  place(spot: { floor: number; x: number; z: number }): void;
}

export interface Furnishing {
  readonly lamps: readonly LampPoint[];
  readonly hides: readonly HideEntry[];
  readonly props: readonly PropEntry[];
  readonly key: KeyItem;
  readonly colliders: readonly Mesh[];
}

const flat = (scene: Scene, name: string, hex: string, emissive?: string): StandardMaterial => {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.specularColor = new Color3(0.08, 0.08, 0.08);
  if (emissive) m.emissiveColor = Color3.FromHexString(emissive);
  return m;
};

export function furnishMansion(scene: Scene): Furnishing {
  const root = new TransformNode("furnishing", scene);
  const colliderBoxes: Mesh[] = [];
  const lamps: LampPoint[] = [];

  const solid = (floor: number, x: number, z: number, w: number, d: number, h: number, opaque: boolean): void => {
    const box = MeshBuilder.CreateBox("solid", { width: w, height: h, depth: d }, scene);
    box.position.set(x, floor * FLOOR_HEIGHT + h / 2, z);
    box.computeWorldMatrix(true);
    box.metadata = { opaque };
    colliderBoxes.push(box);
  };

  for (const { floor, colisores, luzes } of Object.values(MANSION.andares)) {
    for (const [x0, z0, x1, z1, top] of colisores) {
      const { height, opaque } = furnitureCollider(top);
      solid(floor, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, height, opaque);
    }
    for (const { x, y, z } of luzes) lamps.push({ floor, x, y: Math.min(y, floor * FLOOR_HEIGHT + MAX_LAMP_HEIGHT), z });
  }

  const hides: HideEntry[] = [];
  const curtainMaterial = flat(scene, "curtain", "#5a1020");
  for (const spec of HIDING_SPOTS) {
    const y = spec.floor * FLOOR_HEIGHT;
    if (spec.size) {
      const [width, height, depth] = spec.size;
      const curtain = MeshBuilder.CreateBox("curtain", { width, height, depth }, scene);
      curtain.parent = root;
      curtain.position.set(spec.x, y + height / 2, spec.z);
      curtain.material = curtainMaterial;
      curtain.isPickable = false;
      solid(spec.floor, spec.x, spec.z, width, depth, height, true);
    }
    hides.push({
      spec,
      floor: spec.floor,
      spot: new HidingSpot({ x: spec.x, y, z: spec.z }, { x: spec.exit[0], z: spec.exit[1] }),
    });
  }

  const propEntries: PropEntry[] = [];
  const ceramic = flat(scene, "ceramic", "#7a4d8c");
  const radioMat = flat(scene, "radio", "#6b4423");
  const standMat = flat(scene, "stand", "#2e1d18");
  const frameMat = flat(scene, "frame", "#8a6a2a");
  const canvasMat = flat(scene, "canvas", "#2a1c26");
  const block = (name: string, width: number, height: number, depth: number, material: StandardMaterial, parent: TransformNode): Mesh => {
    const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    mesh.parent = parent;
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  };
  for (const spec of PROPS) {
    const node = new TransformNode(`prop-${spec.id}`, scene);
    node.parent = root;
    node.rotation.y = spec.rotY ?? 0;
    const top = spec.floor * FLOOR_HEIGHT + spec.y;
    if (spec.stand) {
      const stand = block("stand", 0.44, spec.y, 0.32, standMat, root);
      stand.position.set(spec.x, top - spec.y / 2, spec.z);
      solid(spec.floor, spec.x, spec.z, 0.44, 0.32, spec.y, false);
    }
    if (spec.kind === "vaso") {
      const body = MeshBuilder.CreateSphere("vase", { diameter: 0.34, segments: 8 }, scene);
      body.scaling.y = 1.3;
      body.parent = node;
      body.position.y = 0.3;
      body.material = ceramic;
      body.isPickable = false;
      node.position.set(spec.x, top - 0.08, spec.z);
    } else if (spec.kind === "radio") {
      block("radio", 0.4, 0.26, 0.16, radioMat, node).position.y = 0.13;
      node.position.set(spec.x, top, spec.z);
    } else {
      block("frame", 0.7, 0.9, 0.05, frameMat, node);
      block("canvas", 0.56, 0.76, 0.02, canvasMat, node).position.z = 0.025;
      node.position.set(spec.x, top, spec.z);
    }
    propEntries.push({ spec, node, home: { x: node.position.x, y: node.position.y, z: node.position.z } });
  }

  const keyNode = new TransformNode("key", scene);
  keyNode.parent = root;
  const gold = flat(scene, "key-gold", "#e6b84a", "#8a6a1a");
  const ring = MeshBuilder.CreateTorus("key-ring", { diameter: 0.16, thickness: 0.035, tessellation: 12 }, scene);
  ring.parent = keyNode;
  ring.rotation.x = Math.PI / 2;
  ring.material = gold;
  const shaft = MeshBuilder.CreateBox("key-shaft", { width: 0.035, height: 0.035, depth: 0.2 }, scene);
  shaft.parent = keyNode;
  shaft.position.z = 0.16;
  shaft.material = gold;
  for (const m of [ring, shaft]) m.isPickable = false;
  const keyLamp = { floor: 0, x: 0, y: 0, z: 0 };
  lamps.push(keyLamp);
  const key = {
    node: keyNode,
    floor: 0,
    x: 0,
    z: 0,
    place(spot: { floor: number; x: number; z: number }): void {
      const base = spot.floor * FLOOR_HEIGHT;
      Object.assign(key, { floor: spot.floor, x: spot.x, z: spot.z });
      Object.assign(keyLamp, { floor: spot.floor, x: spot.x, y: base + 1.1, z: spot.z });
      keyNode.position.set(spot.x, base + 0.95, spot.z);
    },
  };
  key.place(KEY_SPOTS[0]!);

  const colliders = mergeSolids(colliderBoxes, root);
  return {
    lamps,
    hides,
    props: propEntries,
    key,
    colliders,
  };
}

function mergeSolids(boxes: Mesh[], parent: TransformNode): Mesh[] {
  const opaque = boxes.filter((b) => (b.metadata as { opaque: boolean }).opaque);
  const low = boxes.filter((b) => !(b.metadata as { opaque: boolean }).opaque);
  const make = (list: Mesh[], name: string, isOpaque: boolean): Mesh | null => {
    if (list.length === 0) return null;
    const merged = Mesh.MergeMeshes(list, true, true, undefined, true, false);
    if (!merged) return null;
    merged.name = name;
    merged.parent = parent;
    merged.isVisible = false;
    merged.checkCollisions = true;
    merged.metadata = { opaque: isOpaque };
    merged.freezeWorldMatrix();
    return merged;
  };
  return [make(opaque, "solids-opaque", true), make(low, "solids-low", false)].filter((m): m is Mesh => m !== null);
}
