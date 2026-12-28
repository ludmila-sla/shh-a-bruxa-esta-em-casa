import type { Scene } from "@babylonjs/core/scene";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import "@babylonjs/core/Meshes/instancedMesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { color, makeMaterial } from "./Palette";
import { paintTexture, sky } from "./Textures";
import type { PropLibrary } from "../assets/PropLibrary";
import { CELL, COLS, GROUND, WORLD_SCALE as K } from "../world/mansion/Layout";

function makeTree(scene: Scene, material: StandardMaterial): Mesh {
  const parts: Mesh[] = [];
  const trunk = MeshBuilder.CreateCylinder("tree-trunk", { height: 2, diameter: 0.5, tessellation: 6 }, scene);
  trunk.position.y = 1;
  parts.push(trunk);
  for (let i = 0; i < 4; i++) {
    const cone = MeshBuilder.CreateCylinder("tree-cone", { height: 3.2 - i * 0.4, diameterTop: 0, diameterBottom: 3.4 - i * 0.7, tessellation: 7 }, scene);
    cone.position.y = 2.6 + i * 1.7;
    parts.push(cone);
  }
  const merged = Mesh.MergeMeshes(parts, true, true, undefined, false, false)!;
  merged.name = "tree-master";
  merged.material = material;
  merged.isVisible = false;
  merged.isPickable = false;
  merged.checkCollisions = false;
  return merged;
}

const GROUND_UNDER_ROOF = GROUND.length - 1;

export function buildEnvironment(scene: Scene, props: PropLibrary | null): void {
  const skyMaterial = new StandardMaterial("sky-material", scene);
  skyMaterial.backFaceCulling = false;
  skyMaterial.disableLighting = true;
  skyMaterial.fogEnabled = false;
  skyMaterial.emissiveTexture = paintTexture(scene, "sky", 1024, 512, sky);
  const dome = MeshBuilder.CreateSphere("sky-dome", { diameter: 400, segments: 16 }, scene);
  dome.material = skyMaterial;
  dome.infiniteDistance = true;
  dome.isPickable = false;
  dome.checkCollisions = false;

  const groundMaterial = makeMaterial(scene, "outside-ground", "#101a1c", { specular: 0 });
  const [houseX, houseZ] = [COLS * CELL, GROUND_UNDER_ROOF * CELL];
  const around: readonly (readonly [number, number, number, number])[] = [
    [-130, 0, -130, 130],
    [houseX, 130, -130, 130],
    [0, houseX, -130, 0],
    [0, houseX, houseZ, 130],
  ];
  for (const [x0, x1, z0, z1] of around) {
    const ground = MeshBuilder.CreateGround("outside-ground", { width: x1 - x0, height: z1 - z0 }, scene);
    ground.position.set((x0 + x1) / 2, -0.03, (z0 + z1) / 2);
    ground.material = groundMaterial;
    ground.isPickable = false;
    ground.checkCollisions = false;
  }

  const treeMaterial = makeMaterial(scene, "tree-material", "#0b1218", { specular: 0 });
  treeMaterial.emissiveColor = color("#070b14");
  const master = makeTree(scene, treeMaterial);
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.07;
    const distance = 20 + (i % 4) * 4.5;
    const tree = master.createInstance(`tree-${i}`);
    tree.position.set(12 * K + Math.cos(angle) * distance * 1.3, 0, 9 * K + Math.sin(angle) * distance);
    const scale = 0.9 + (i % 5) * 0.25;
    tree.scaling.set(scale, scale, scale);
    tree.isPickable = false;
  }

  const path = MeshBuilder.CreateGround("garden-path", { width: 2.4, height: 9 * K }, scene);
  path.position.set(11 * K, -0.02, 22.5 * K);
  path.material = makeMaterial(scene, "garden-path", "#2a2630", { specular: 0 });
  path.isPickable = false;
  path.checkCollisions = false;

  if (!props) return;
  const place = (model: string, x: number, z: number, rotY: number, scale: number): void => {
    const instance = props.spawn(model, `garden-${model}`);
    if (!instance) return;
    instance.root.position.set(x * K, 0, z * K);
    instance.root.rotation.y = rotY;
    instance.root.scaling.setAll(scale);
    for (const mesh of instance.meshes) mesh.isPickable = false;
  };
  const sides = [-1, 1];
  for (let i = 0; i < 4; i++) {
    for (const side of sides) {
      const z = 19.6 + i * 2.2;
      place(i % 2 === 0 ? "lantern_standing" : "pumpkin_orange_jackolantern", 11 + side * 1.7, z, side * 0.6, 1);
    }
  }
  place("pumpkin_orange", 6.5, 20.2, 0.4, 1.4);
  place("pumpkin_yellow_small", 16.2, 20.8, 1.1, 1.3);
  place("skull_candle", 14.8, 19.4, 2.2, 1);
  place("pumpkin_orange", 3.2, 19.4, 2.4, 1.2);
  place("shrine_candles", 20.5, 20.2, 3.2, 1.2);
}
