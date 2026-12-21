import type { Scene } from "@babylonjs/core/scene";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import type { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { color, makeMaterial, PALETTE } from "./Palette";
import { darkWood, glowSpot, mansionPainting, moonbeam, paintTexture, rug, stoneFloor, wallpaper, windowMoon, woodFloor } from "./Textures";

type V3 = [number, number, number];

function finish<T extends Mesh>(mesh: T): T {
  mesh.checkCollisions = false;
  mesh.isPickable = false;
  return mesh;
}

function box(scene: Scene, name: string, material: StandardMaterial, size: V3, at: V3): Mesh {
  const mesh = MeshBuilder.CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, scene);
  mesh.position.set(at[0], at[1], at[2]);
  mesh.material = material;
  return finish(mesh);
}

function sphere(scene: Scene, name: string, material: StandardMaterial, d: number, at: V3, scale: V3 = [1, 1, 1]): Mesh {
  const mesh = MeshBuilder.CreateSphere(name, { diameter: d, segments: 12 }, scene);
  mesh.position.set(at[0], at[1], at[2]);
  mesh.scaling.set(scale[0], scale[1], scale[2]);
  mesh.material = material;
  return finish(mesh);
}

function cylinder(scene: Scene, name: string, material: StandardMaterial, h: number, top: number, bottom: number, at: V3): Mesh {
  const mesh = MeshBuilder.CreateCylinder(name, { height: h, diameterTop: top, diameterBottom: bottom, tessellation: 16 }, scene);
  mesh.position.set(at[0], at[1], at[2]);
  mesh.material = material;
  return finish(mesh);
}

function torus(scene: Scene, name: string, material: StandardMaterial, d: number, t: number, at: V3): Mesh {
  const mesh = MeshBuilder.CreateTorus(name, { diameter: d, thickness: t, tessellation: 24 }, scene);
  mesh.position.set(at[0], at[1], at[2]);
  mesh.material = material;
  return finish(mesh);
}

function reskin(scene: Scene, name: string, material: StandardMaterial): Mesh | null {
  const mesh = scene.getMeshByName(name) as Mesh | null;
  if (mesh) mesh.material = material;
  return mesh;
}

function textured(scene: Scene, name: string, tex: Texture, u = 1, v = 1): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  tex.uScale = u;
  tex.vScale = v;
  material.diffuseTexture = tex;
  material.specularColor = color("#000000");
  return material;
}

function decal(scene: Scene, name: string, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, size: [number, number], at: V3, rotationY = 0): Mesh {
  const material = new StandardMaterial(`${name}-material`, scene);
  const tex = paintTexture(scene, `${name}-tex`, 128, 128, paint, true);
  material.diffuseTexture = tex;
  material.emissiveTexture = tex;
  material.opacityTexture = tex;
  material.disableLighting = true;
  material.alphaMode = Engine.ALPHA_ADD;
  material.backFaceCulling = false;
  material.zOffset = -2;
  const plane = MeshBuilder.CreateGround(name, { width: size[0], height: size[1] }, scene);
  plane.position.set(at[0], at[1], at[2]);
  plane.rotation.y = rotationY;
  plane.material = material;
  plane.renderingGroupId = 0;
  return finish(plane);
}

function pumpkin(scene: Scene, id: string, x: number, z: number, glow: StandardMaterial, stem: StandardMaterial, skin: StandardMaterial): void {
  sphere(scene, `${id}-body`, skin, 0.7, [x, 0.27, z], [1, 0.78, 1]);
  sphere(scene, `${id}-rib-l`, skin, 0.5, [x - 0.2, 0.27, z + 0.04], [0.6, 0.78, 0.9]);
  sphere(scene, `${id}-rib-r`, skin, 0.5, [x + 0.2, 0.27, z + 0.04], [0.6, 0.78, 0.9]);
  cylinder(scene, `${id}-stem`, stem, 0.18, 0.06, 0.1, [x, 0.6, z]);
  sphere(scene, `${id}-eye-l`, glow, 0.1, [x - 0.13, 0.33, z + 0.3], [1, 1.3, 0.5]);
  sphere(scene, `${id}-eye-r`, glow, 0.1, [x + 0.13, 0.33, z + 0.3], [1, 1.3, 0.5]);
  sphere(scene, `${id}-mouth`, glow, 0.2, [x, 0.2, z + 0.31], [1.4, 0.4, 0.4]);
}

function lantern(scene: Scene, id: string, x: number, y: number, z: number, iron: StandardMaterial, glow: StandardMaterial, lit: boolean): void {
  cylinder(scene, `${id}-chain`, iron, 0.45, 0.03, 0.03, [x, y + 0.55, z]);
  cylinder(scene, `${id}-cap`, iron, 0.14, 0.04, 0.4, [x, y + 0.3, z]);
  box(scene, `${id}-glass`, glow, [0.28, 0.45, 0.28], [x, y, z]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(scene, `${id}-bar`, iron, [0.035, 0.5, 0.035], [x + sx * 0.15, y, z + sz * 0.15]);
  box(scene, `${id}-base`, iron, [0.36, 0.07, 0.36], [x, y - 0.26, z]);
  if (!lit) return;
  const light = new PointLight(`${id}-light`, new Vector3(x, y - 0.1, z), scene);
  light.diffuse = color(PALETTE.candle);
  light.specular = color("#000000");
  light.intensity = 1.1;
  light.range = 10;
}

interface WallInfo {
  readonly mesh: Mesh;
  readonly length: number;
}

function wallOf(scene: Scene, name: string): WallInfo | null {
  const mesh = scene.getMeshByName(name) as Mesh | null;
  if (!mesh) return null;
  mesh.computeWorldMatrix(true);
  const box = mesh.getBoundingInfo().boundingBox;
  const length = Math.max(box.extendSizeWorld.x, box.extendSizeWorld.z) * 2;
  return { mesh, length };
}

export function applyAesthetics(scene: Scene): void {
  const wallNames = ["wall-room-north", "wall-room-south", "wall-room-west", "wall-room-east-a", "wall-room-east-b", "wall-corridor-north", "wall-corridor-south", "wall-corridor-end"];
  const paper = paintTexture(scene, "wallpaper", 256, 256, wallpaper);
  const wood = makeMaterial(scene, "wood", "#5a3820");
  const woodTex = paintTexture(scene, "wood-panel", 128, 128, darkWood);
  const panel = textured(scene, "wainscot", woodTex, 3, 1);
  const trimMaterial = makeMaterial(scene, "trim", "#3a2418");
  const gold = makeMaterial(scene, "gold", PALETTE.gold, { emissive: PALETTE.gold, emissiveScale: 0.25, specular: 0.3 });

  for (const name of wallNames) {
    const info = wallOf(scene, name);
    if (!info) continue;
    const tex = paper.clone() as Texture;
    info.mesh.material = textured(scene, `${name}-material`, tex, info.length / 3, 1);
    const size = info.mesh.getBoundingInfo().boundingBox.extendSizeWorld;
    const position = info.mesh.position;
    box(scene, `${name}-wainscot`, panel, [size.x * 2 + 0.06, 1.0, size.z * 2 + 0.06], [position.x, 0.5, position.z]);
    box(scene, `${name}-cap`, trimMaterial, [size.x * 2 + 0.12, 0.07, size.z * 2 + 0.12], [position.x, 1.03, position.z]);
    box(scene, `${name}-skirting`, trimMaterial, [size.x * 2 + 0.1, 0.16, size.z * 2 + 0.1], [position.x, 0.08, position.z]);
    box(scene, `${name}-crown`, trimMaterial, [size.x * 2 + 0.12, 0.14, size.z * 2 + 0.12], [position.x, 2.92, position.z]);
  }

  const stone = paintTexture(scene, "stone", 256, 256, stoneFloor);
  reskin(scene, "floor", textured(scene, "floor-stone", stone, 8, 5.3));

  const roomFloor = MeshBuilder.CreateGround("room-wood", { width: 8, height: 8 }, scene);
  roomFloor.position.set(-4, 0.006, 0);
  roomFloor.material = textured(scene, "room-wood-material", paintTexture(scene, "wood-floor", 256, 256, woodFloor), 4, 4);
  finish(roomFloor);

  const runner = MeshBuilder.CreateGround("corridor-rug", { width: 11, height: 1.1 }, scene);
  runner.position.set(6.2, 0.01, 0);
  runner.material = textured(scene, "runner-material", paintTexture(scene, "runner", 256, 256, rug), 3.5, 1);
  finish(runner);

  const carpet = MeshBuilder.CreateGround("rug", { width: 4.4, height: 3.2 }, scene);
  carpet.position.set(-3.6, 0.012, 0.2);
  carpet.material = textured(scene, "rug-material", paintTexture(scene, "rug", 256, 256, rug), 1, 1);
  finish(carpet);

  const woodDarkTex = textured(scene, "wood-dark-material", paintTexture(scene, "wood-dark", 128, 128, darkWood), 1, 1);
  reskin(scene, "furniture-table", textured(scene, "table-material", paintTexture(scene, "table", 128, 128, darkWood), 2, 1));
  reskin(scene, "furniture-shelf", woodDarkTex);
  reskin(scene, "furniture-crate", wood);
  reskin(scene, "hiding-wardrobe", textured(scene, "wardrobe-material-art", paintTexture(scene, "wardrobe", 128, 128, darkWood), 1, 2));
  reskin(scene, "door-panel", textured(scene, "door-art", paintTexture(scene, "door", 128, 128, darkWood), 1, 2));

  const iron = makeMaterial(scene, "iron", "#1a1822", { specular: 0.2 });
  const flame = makeMaterial(scene, "flame", PALETTE.candle, { emissive: PALETTE.candle });
  const wax = makeMaterial(scene, "wax", "#efe2c4", { emissive: "#3a3020" });
  const orange = makeMaterial(scene, "pumpkin", PALETTE.pumpkin, { emissive: "#501a04" });
  const stem = makeMaterial(scene, "stem", PALETTE.stem);
  const velvet = makeMaterial(scene, "velvet", "#6a1028", { emissive: "#18030a" });
  const black = makeMaterial(scene, "cat", "#0a0910");
  const eyes = makeMaterial(scene, "cat-eyes", "#d6ff3a", { emissive: "#d6ff3a" });
  const books = ["#6a1a1a", "#1f3a4a", "#3d2a14", "#2a4a2a", "#4a1a4a"].map((c, i) => makeMaterial(scene, `book-${i}`, c));

  box(scene, "wardrobe-crown", gold, [1.36, 0.1, 0.92], [-6.5, 2.25, 3.4]);
  box(scene, "wardrobe-plinth", trimMaterial, [1.3, 0.12, 0.88], [-6.5, 0.06, 3.4]);
  box(scene, "wardrobe-split", gold, [0.03, 2.0, 0.02], [-6.5, 1.1, 2.99]);
  sphere(scene, "wardrobe-knob-l", gold, 0.1, [-6.56, 1.1, 2.97]);
  sphere(scene, "wardrobe-knob-r", gold, 0.1, [-6.44, 1.1, 2.97]);

  const gilt = (name: string, w: number, h: number, x: number, y: number, z: number, paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): void => {
    box(scene, `${name}-frame`, gold, [w + 0.18, h + 0.18, 0.07], [x, y, z]);
    const canvas = MeshBuilder.CreatePlane(`${name}-art`, { width: w, height: h }, scene);
    canvas.position.set(x, y, z + 0.045);
    canvas.rotation.y = Math.PI;
    const mat = new StandardMaterial(`${name}-material`, scene);
    const tex = paintTexture(scene, `${name}-tex`, 128, 128, paint);
    mat.diffuseTexture = tex;
    mat.emissiveTexture = tex;
    mat.emissiveColor = color("#777777");
    mat.specularColor = color("#000000");
    canvas.material = mat;
    finish(canvas);
  };
  gilt("painting-a", 1.3, 0.95, -5.4, 1.95, -3.8, mansionPainting);
  gilt("painting-b", 0.8, 1.1, -2.3, 1.9, -3.8, windowMoon);

  const sky = textured(scene, "window-art", paintTexture(scene, "window-moon", 128, 128, windowMoon), 1, 1);
  sky.emissiveTexture = sky.diffuseTexture;
  sky.disableLighting = true;
  const win = MeshBuilder.CreatePlane("window", { width: 1.3, height: 2.0 }, scene);
  win.position.set(-7.83, 1.75, 0);
  win.rotation.y = -Math.PI / 2;
  win.material = sky;
  finish(win);
  box(scene, "window-sill", trimMaterial, [0.3, 0.08, 1.6], [-7.75, 0.72, 0]);
  box(scene, "window-lintel", trimMaterial, [0.25, 0.1, 1.6], [-7.78, 2.8, 0]);
  for (const sz of [-1, 1]) {
    box(scene, "curtain", velvet, [0.14, 2.15, 0.45], [-7.72, 1.75, sz * 0.9]);
    box(scene, "curtain-fold", velvet, [0.18, 2.1, 0.15], [-7.7, 1.75, sz * 0.7]);
  }
  box(scene, "curtain-rod", gold, [0.06, 0.06, 2.4], [-7.72, 2.88, 0]);
  decal(scene, "moonbeam", moonbeam, [4.2, 2.2], [-5.7, 0.02, 0], 0);

  cylinder(scene, "candle", wax, 0.28, 0.08, 0.08, [-5, 0.94, 1.5]);
  cylinder(scene, "candlestick", iron, 0.06, 0.2, 0.2, [-5, 0.83, 1.5]);
  sphere(scene, "candle-flame", flame, 0.1, [-5, 1.14, 1.5], [1, 1.7, 1]);
  const candleLight = new PointLight("candle-light", new Vector3(-5, 1.4, 1.5), scene);
  candleLight.diffuse = color(PALETTE.candle);
  candleLight.specular = color("#000000");
  candleLight.range = 9;
  scene.onBeforeRenderObservable.add(() => {
    const t = performance.now();
    candleLight.intensity = 1 + Math.sin(t / 120) * 0.1 + Math.sin(t / 53) * 0.05;
  });
  decal(scene, "candle-glow", glowSpot("rgba(255,170,70,0.55)"), [5, 5], [-5, 0.022, 1.5]);

  books.forEach((material, i) => box(scene, `book-${i}`, material, [0.16, 0.36 - (i % 3) * 0.04, 0.42], [-7.55, 0.52, -3.05 + i * 0.19]));
  box(scene, "book-open-l", books[0]!, [0.22, 0.04, 0.3], [-4.78, 0.84, 1.1]);
  box(scene, "book-open-r", books[2]!, [0.22, 0.04, 0.3], [-4.54, 0.84, 1.1]);

  pumpkin(scene, "pumpkin-a", -1.2, 3.1, flame, stem, orange);
  pumpkin(scene, "pumpkin-b", -7.2, -3.3, flame, stem, orange);
  pumpkin(scene, "pumpkin-c", 10.6, 0.6, flame, stem, orange);
  decal(scene, "pumpkin-glow-a", glowSpot("rgba(255,120,30,0.45)"), [2.6, 2.6], [-1.2, 0.022, 3.2]);
  decal(scene, "pumpkin-glow-b", glowSpot("rgba(255,120,30,0.45)"), [2.6, 2.6], [-7.2, 0.022, -3.2]);
  decal(scene, "pumpkin-glow-c", glowSpot("rgba(255,120,30,0.45)"), [2.6, 2.6], [10.6, 0.022, 0.7]);

  sphere(scene, "cat-body", black, 0.55, [-7.5, 2.2, -2], [1.1, 0.95, 1.4]);
  sphere(scene, "cat-chest", black, 0.4, [-7.5, 2.25, -1.78]);
  sphere(scene, "cat-head", black, 0.34, [-7.5, 2.48, -1.72]);
  cylinder(scene, "cat-ear-l", black, 0.16, 0.0, 0.11, [-7.6, 2.68, -1.72]);
  cylinder(scene, "cat-ear-r", black, 0.16, 0.0, 0.11, [-7.4, 2.68, -1.72]);
  sphere(scene, "cat-eye-l", eyes, 0.07, [-7.57, 2.5, -1.56], [1, 1.4, 0.6]);
  sphere(scene, "cat-eye-r", eyes, 0.07, [-7.43, 2.5, -1.56], [1, 1.4, 0.6]);
  const tail = cylinder(scene, "cat-tail", black, 0.7, 0.07, 0.1, [-7.5, 2.0, -2.32]);
  tail.rotation.x = 0.6;
  const shelfTop = scene.getMeshByName("furniture-shelf");
  if (shelfTop) shelfTop.material = woodDarkTex;

  const chandelier = torus(scene, "chandelier-ring", iron, 1.1, 0.06, [-3.6, 2.35, 0.2]);
  chandelier.renderingGroupId = 0;
  cylinder(scene, "chandelier-chain", iron, 0.5, 0.03, 0.03, [-3.6, 2.7, 0.2]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const cx = -3.6 + Math.cos(a) * 0.55;
    const cz = 0.2 + Math.sin(a) * 0.55;
    cylinder(scene, "chandelier-candle", wax, 0.2, 0.05, 0.05, [cx, 2.48, cz]);
    sphere(scene, "chandelier-flame", flame, 0.07, [cx, 2.65, cz], [1, 1.7, 1]);
  }
  decal(scene, "chandelier-glow", glowSpot("rgba(255,180,90,0.38)"), [6.5, 6.5], [-3.6, 0.024, 0.2]);

  lantern(scene, "lantern-corridor", 6, 2.2, -0.75, iron, flame, true);
  lantern(scene, "lantern-corridor-b", 10.5, 2.2, 0.75, iron, flame, false);
  decal(scene, "lantern-glow-a", glowSpot("rgba(255,170,70,0.5)"), [5, 5], [6, 0.024, 0]);
  decal(scene, "lantern-glow-b", glowSpot("rgba(255,170,70,0.5)"), [5, 5], [10.5, 0.024, 0]);
}
