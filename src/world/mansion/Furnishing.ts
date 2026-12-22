import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import "@babylonjs/core/Meshes/instancedMesh";
import type { PropLibrary } from "../../assets/PropLibrary";
import { HidingSpot } from "../HidingSpot";
import { FLOOR_HEIGHT, DECOR, HIDING_SPOTS, KEY_ITEM, PROPS, type Decor, type HideSpec, type PropSpec } from "./Layout";

/** Os modelos vêm grandes demais para células de 2 m: reduz para sobrar espaço de circulação. */
export const PROP_SCALE = 0.9;
/** As caixas de colisão foram medidas para móveis a 75%; acompanham a escala atual. */
const SOLID_SCALE = PROP_SCALE / 0.75;
const TALL = /shelf|cabinet|pillar|coffin|bed_double/;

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
}

export interface Furnishing {
  readonly lamps: readonly LampPoint[];
  readonly hides: readonly HideEntry[];
  readonly props: readonly PropEntry[];
  readonly key: KeyItem;
  readonly colliders: readonly Mesh[];
  readonly missingModels: readonly string[];
}

const flat = (scene: Scene, name: string, hex: string, emissive?: string): StandardMaterial => {
  const m = new StandardMaterial(name, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.specularColor = new Color3(0.08, 0.08, 0.08);
  if (emissive) m.emissiveColor = Color3.FromHexString(emissive);
  return m;
};

export function furnishMansion(scene: Scene, props: PropLibrary | null): Furnishing {
  const root = new TransformNode("furnishing", scene);
  const colliderBoxes: Mesh[] = [];
  const lamps: LampPoint[] = [];

  const flame = MeshBuilder.CreateSphere("flame-master", { diameter: 0.1, segments: 4 }, scene);
  flame.material = flat(scene, "flame", "#ffb347", "#ffb347");
  flame.isVisible = false;
  flame.isPickable = false;

  const solid = (floor: number, x: number, z: number, w: number, d: number, h: number, opaque: boolean): void => {
    const box = MeshBuilder.CreateBox("solid", { width: w * SOLID_SCALE, height: h, depth: d * SOLID_SCALE }, scene);
    box.position.set(x, floor * FLOOR_HEIGHT + h / 2, z);
    box.computeWorldMatrix(true);
    box.metadata = { opaque };
    colliderBoxes.push(box);
  };

  const place = (model: string, floor: number, x: number, y: number, z: number, rotY: number, lamp: boolean): void => {
    const instance = props?.spawn(model, `prop-${model}`);
    if (!instance) return;
    instance.root.parent = root;
    // Itens sobre móveis (y baixo) acompanham a escala; quadros na parede mantêm a altura.
    const lift = y < 1.2 ? y * PROP_SCALE : y;
    instance.root.scaling.setAll(PROP_SCALE);
    instance.root.position.set(x, floor * FLOOR_HEIGHT + lift, z);
    instance.root.rotation.y = rotY;
    if (lamp) {
      instance.root.computeWorldMatrix(true);
      const bounds = instance.root.getHierarchyBoundingVectors(true);
      const top = bounds.max.y;
      lamps.push({ floor, x, y: top - 0.05, z });
      const f = flame.createInstance("flame");
      f.parent = root;
      f.position.set(x, top - 0.1, z);
      f.isPickable = false;
    }
  };

  const decor = (d: Decor): void => {
    place(d.model, d.floor, d.x, d.y ?? 0, d.z, d.rotY ?? 0, d.lamp ?? false);
    if (d.solid) solid(d.floor, d.x, d.z, d.solid[0], d.solid[1], TALL.test(d.model) ? 2.2 : 0.9, TALL.test(d.model));
  };
  for (const d of DECOR) decor(d);

  const hides: HideEntry[] = [];
  const curtainMaterial = flat(scene, "curtain", "#5a1020");
  for (const spec of HIDING_SPOTS) {
    if (spec.model) place(spec.model, spec.floor, spec.x, 0, spec.z, spec.rotY, false);
    else {
      const curtain = MeshBuilder.CreateBox("curtain", { width: spec.size[0], height: spec.size[1], depth: spec.size[2] }, scene);
      curtain.parent = root;
      curtain.position.set(spec.x, spec.floor * FLOOR_HEIGHT + spec.size[1] / 2, spec.z);
      curtain.material = curtainMaterial;
      curtain.isPickable = false;
    }
    const sideways = Math.abs(Math.sin(spec.rotY)) > 0.5;
    solid(spec.floor, spec.x, spec.z, sideways ? spec.size[2] : spec.size[0], sideways ? spec.size[0] : spec.size[2], spec.size[1], true);
    const y = spec.floor * FLOOR_HEIGHT;
    hides.push({
      spec,
      floor: spec.floor,
      spot: new HidingSpot({ x: spec.x, y, z: spec.z }, { x: spec.exit[0], z: spec.exit[1] }),
    });
  }

  const propEntries: PropEntry[] = [];
  const ceramic = flat(scene, "ceramic", "#7a4d8c");
  const radioMat = flat(scene, "radio", "#6b4423");
  for (const spec of PROPS) {
    const node = new TransformNode(`prop-${spec.id}`, scene);
    node.parent = root;
    const base = spec.floor * FLOOR_HEIGHT;
    if (spec.kind === "vaso") {
      const body = MeshBuilder.CreateSphere("vase", { diameter: 0.34, segments: 8 }, scene);
      body.scaling.y = 1.3;
      body.parent = node;
      body.position.y = 0.3;
      body.material = ceramic;
      body.isPickable = false;
      node.position.set(spec.x, base + 0.6, spec.z);
    } else if (spec.kind === "radio") {
      const body = MeshBuilder.CreateBox("radio", { width: 0.4, height: 0.26, depth: 0.16 }, scene);
      body.parent = node;
      body.position.y = 0.13;
      body.material = radioMat;
      body.isPickable = false;
      node.position.set(spec.x, base + 0.8, spec.z);
    } else {
      const instance = props?.spawn("pictureframe_small_A", `prop-${spec.id}-model`);
      if (instance) instance.root.parent = node;
      node.position.set(spec.x, base + 1.7, spec.z);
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
  keyNode.position.set(KEY_ITEM.x, KEY_ITEM.floor * FLOOR_HEIGHT + 0.95, KEY_ITEM.z);
  lamps.push({ floor: KEY_ITEM.floor, x: KEY_ITEM.x, y: KEY_ITEM.floor * FLOOR_HEIGHT + 1.1, z: KEY_ITEM.z });

  const colliders = mergeSolids(colliderBoxes, root);
  return {
    lamps,
    hides,
    props: propEntries,
    key: { node: keyNode, floor: KEY_ITEM.floor, x: KEY_ITEM.x, z: KEY_ITEM.z },
    colliders,
    missingModels: props ? [...props.missing] : [],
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
