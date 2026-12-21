import type { Scene } from "@babylonjs/core/scene";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import "@babylonjs/core/Meshes/instancedMesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { color, makeMaterial } from "./Palette";
import { paintTexture, sky, darkWood } from "./Textures";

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

export function buildEnvironment(scene: Scene): void {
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

  const ground = MeshBuilder.CreateGround("outside-ground", { width: 260, height: 260 }, scene);
  ground.position.y = -0.03;
  ground.material = makeMaterial(scene, "outside-ground", "#101a1c", { specular: 0 });
  ground.isPickable = false;
  ground.checkCollisions = false;

  const treeMaterial = makeMaterial(scene, "tree-material", "#0b1218", { specular: 0 });
  treeMaterial.emissiveColor = color("#070b14");
  const master = makeTree(scene, treeMaterial);
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.07;
    const distance = 20 + (i % 4) * 4.5;
    const tree = master.createInstance(`tree-${i}`);
    tree.position.set(2 + Math.cos(angle) * distance * 1.3, 0, Math.sin(angle) * distance);
    const scale = 0.9 + (i % 5) * 0.25;
    tree.scaling.set(scale, scale, scale);
    tree.isPickable = false;
  }

  const beamMaterial = new StandardMaterial("beam-material", scene);
  beamMaterial.diffuseTexture = paintTexture(scene, "beam", 64, 64, darkWood);
  beamMaterial.specularColor = color("#000000");
  const ceilingMaterial = makeMaterial(scene, "ceiling-material", "#2a1722", { specular: 0 });

  const ceiling = (name: string, x: number, z: number, width: number, depth: number): void => {
    const plane = MeshBuilder.CreateGround(name, { width, height: depth }, scene);
    plane.position.set(x, 3, z);
    plane.rotation.x = Math.PI;
    plane.material = ceilingMaterial;
    plane.isPickable = false;
    plane.checkCollisions = false;
  };
  ceiling("ceiling-room", -4, 0, 8.3, 8.3);
  ceiling("ceiling-corridor", 6, 0, 12.3, 2.3);

  const beam = (x: number, z: number, w: number, d: number): void => {
    const mesh = MeshBuilder.CreateBox("beam", { width: w, height: 0.28, depth: d }, scene);
    mesh.position.set(x, 2.84, z);
    mesh.material = beamMaterial;
    mesh.isPickable = false;
    mesh.checkCollisions = false;
  };
  for (let i = 0; i < 4; i++) beam(-7 + i * 2, 0, 0.3, 8.1);
  beam(-4, 0, 8.1, 0.3);
  for (let i = 0; i < 6; i++) beam(1 + i * 2, 0, 0.3, 2.1);
}
