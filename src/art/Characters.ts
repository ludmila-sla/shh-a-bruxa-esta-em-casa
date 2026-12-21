import type { Scene } from "@babylonjs/core/scene";
import { Engine } from "@babylonjs/core/Engines/engine";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { makeMaterial, PALETTE } from "./Palette";
import { glowSpot, paintTexture } from "./Textures";

export interface CharacterModel {
  readonly root: TransformNode;
  setVisible(visible: boolean): void;
}

type V3 = [number, number, number];

class Builder {
  private counter = 0;

  constructor(
    private readonly scene: Scene,
    private readonly parent: TransformNode,
    private readonly prefix: string,
  ) {}

  private adopt(mesh: Mesh, material: StandardMaterial, at: V3): Mesh {
    mesh.parent = this.parent;
    mesh.position.set(at[0], at[1], at[2]);
    mesh.material = material;
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    return mesh;
  }

  private name(kind: string): string {
    this.counter += 1;
    return `${this.prefix}-${kind}-${this.counter}`;
  }

  lathe(material: StandardMaterial, profile: Array<[number, number]>, at: V3, tessellation = 28): Mesh {
    const shape = profile.map(([r, y]) => new Vector3(r, y, 0));
    const mesh = MeshBuilder.CreateLathe(this.name("lathe"), { shape, tessellation, sideOrientation: 2 }, this.scene);
    mesh.material = material;
    return this.adopt(mesh, material, at);
  }

  sphere(material: StandardMaterial, d: number, at: V3, scale: V3 = [1, 1, 1]): Mesh {
    const mesh = MeshBuilder.CreateSphere(this.name("sphere"), { diameter: d, segments: 14 }, this.scene);
    mesh.scaling.set(scale[0], scale[1], scale[2]);
    return this.adopt(mesh, material, at);
  }

  cylinder(material: StandardMaterial, h: number, top: number, bottom: number, at: V3): Mesh {
    const mesh = MeshBuilder.CreateCylinder(this.name("cyl"), { height: h, diameterTop: top, diameterBottom: bottom, tessellation: 18 }, this.scene);
    return this.adopt(mesh, material, at);
  }

  torus(material: StandardMaterial, d: number, t: number, at: V3): Mesh {
    const mesh = MeshBuilder.CreateTorus(this.name("torus"), { diameter: d, thickness: t, tessellation: 24 }, this.scene);
    return this.adopt(mesh, material, at);
  }

  box(material: StandardMaterial, size: V3, at: V3): Mesh {
    const mesh = MeshBuilder.CreateBox(this.name("box"), { width: size[0], height: size[1], depth: size[2] }, this.scene);
    return this.adopt(mesh, material, at);
  }
}

function blobShadow(scene: Scene, parent: TransformNode, radius: number): void {
  const material = new StandardMaterial("blob-shadow-material", scene);
  const tex = paintTexture(scene, "blob-shadow", 64, 64, glowSpot("rgba(0,0,0,0.75)"), true);
  material.diffuseTexture = tex;
  material.opacityTexture = tex;
  material.disableLighting = true;
  material.alphaMode = Engine.ALPHA_COMBINE;
  material.zOffset = -3;
  const disc = MeshBuilder.CreateGround("blob-shadow", { width: radius * 2, height: radius * 2 }, scene);
  disc.parent = parent;
  disc.position.y = 0.03;
  disc.material = material;
  disc.isPickable = false;
  disc.checkCollisions = false;
}

function animate(scene: Scene, body: TransformNode, follow: Mesh, bobHeight: number, swayAngle: number): void {
  let phase = 0;
  let last = follow.position.clone();
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.max(scene.getEngine().getDeltaTime() / 1000, 0.0001);
    const moved = Vector3.Distance(follow.position, last);
    last = follow.position.clone();
    const speed = Math.min(moved / dt, 5);
    const moving = speed > 0.15;
    phase += dt * (4 + speed * 2);
    const target = moving ? Math.abs(Math.sin(phase)) * bobHeight : Math.sin(performance.now() / 700) * 0.012;
    body.position.y += (target - body.position.y) * Math.min(1, dt * 12);
    const sway = moving ? Math.sin(phase) * swayAngle : 0;
    body.rotation.z += (sway - body.rotation.z) * Math.min(1, dt * 10);
  });
}

export function buildWitchModel(scene: Scene, collider: Mesh, height: number): CharacterModel {
  const root = new TransformNode("witch-model", scene);
  root.parent = collider;
  root.position.y = -height / 2;
  root.scaling.setAll(0.92);
  blobShadow(scene, root, 0.9);
  const body = new TransformNode("witch-body", scene);
  body.parent = root;
  const b = new Builder(scene, body, "witch");

  const dress = makeMaterial(scene, "witch-dress", "#7a1630", { specular: 0.12 });
  const dressDark = makeMaterial(scene, "witch-bodice", "#430b1c");
  const lace = makeMaterial(scene, "witch-lace", "#e8a8b8", { emissive: "#301018" });
  const skin = makeMaterial(scene, "witch-skin", PALETTE.skin);
  const hair = makeMaterial(scene, "witch-hair", "#7a4a26");
  const hat = makeMaterial(scene, "witch-hat", "#3a1530");
  const rose = makeMaterial(scene, "witch-rose", "#d02444", { emissive: "#4a0a18" });
  const leaf = makeMaterial(scene, "witch-leaf", "#3a6a2a");
  const lips = makeMaterial(scene, "witch-lips", "#b01a3a");
  const eye = makeMaterial(scene, "witch-eye", "#ffb347", { emissive: "#ffb347" });
  const wood = makeMaterial(scene, "witch-broom-handle", PALETTE.woodMid);
  const straw = makeMaterial(scene, "witch-broom-straw", PALETTE.straw);
  const gold = makeMaterial(scene, "witch-gold", PALETTE.gold, { emissive: PALETTE.gold, emissiveScale: 0.25 });

  b.lathe(lace, [[0.74, 0], [0.8, 0.05], [0.72, 0.1], [0.78, 0.15], [0.66, 0.2], [0.5, 0.2]], [0, 0, 0], 32);
  b.lathe(dress, [[0.7, 0.04], [0.74, 0.1], [0.68, 0.16], [0.72, 0.22], [0.62, 0.32], [0.5, 0.55], [0.36, 0.82], [0.24, 1.05], [0.19, 1.2], [0.24, 1.38], [0.27, 1.5], [0.2, 1.58], [0.12, 1.62]], [0, 0, 0], 32);
  b.lathe(lace, [[0.67, 0.34], [0.69, 0.4], [0.62, 0.46]], [0, 0, 0], 32);
  b.lathe(lace, [[0.46, 0.62], [0.5, 0.68], [0.43, 0.74]], [0, 0, 0], 32);
  b.lathe(dressDark, [[0.2, 1.18], [0.25, 1.32], [0.285, 1.5], [0.2, 1.56], [0.17, 1.4]], [0, 0.0, 0.0], 28).scaling.set(1.02, 1, 1.05);
  b.torus(gold, 0.42, 0.035, [0, 1.2, 0]);
  b.torus(lace, 0.34, 0.06, [0, 1.6, 0]);

  for (const side of [-1, 1]) {
    const arm = b.cylinder(dress, 0.62, 0.1, 0.2, [side * 0.33, 1.3, 0.1]);
    arm.rotation.z = side * 0.5;
    arm.rotation.x = -0.25;
    b.torus(lace, 0.22, 0.05, [side * 0.46, 1.04, 0.14]).rotation.z = side * 0.5;
    b.sphere(skin, 0.11, [side * 0.5, 0.98, 0.17]);
  }

  b.cylinder(skin, 0.12, 0.13, 0.15, [0, 1.68, 0]);
  b.sphere(skin, 0.4, [0, 1.84, 0.02], [1, 1.08, 1]);
  b.sphere(hair, 0.5, [0, 1.88, -0.07], [1.04, 1.08, 1]);
  b.lathe(hair, [[0.2, 0], [0.26, -0.2], [0.24, -0.5], [0.16, -0.72], [0.07, -0.8], [0.03, -0.82]], [0, 1.72, -0.2], 16);
  for (const side of [-1, 1]) {
    b.sphere(hair, 0.18, [side * 0.2, 1.84, 0.1], [0.7, 1.6, 0.7]);
    b.sphere(eye, 0.065, [side * 0.075, 1.86, 0.19], [1, 1.2, 0.6]);
  }
  b.sphere(lips, 0.05, [0, 1.76, 0.2], [1.5, 0.6, 0.6]);
  b.sphere(skin, 0.04, [0, 1.82, 0.21]);

  const brim = b.lathe(hat, [[0.62, 0], [0.6, 0.03], [0.42, 0.05], [0.3, 0.1], [0.28, 0.12]], [0, 2.02, 0], 32);
  brim.rotation.x = -0.08;
  const crown = b.lathe(hat, [[0.28, 0.1], [0.24, 0.3], [0.17, 0.52], [0.1, 0.68], [0.05, 0.8], [0.0, 0.86]], [0, 2.0, 0], 24);
  crown.rotation.x = -0.08;
  const tip = b.lathe(hat, [[0.07, 0], [0.04, 0.14], [0.0, 0.24]], [0, 2.84, -0.07], 14);
  tip.rotation.x = -0.9;
  b.torus(dressDark, 0.58, 0.07, [0, 2.12, -0.01]);
  b.torus(gold, 0.6, 0.015, [0, 2.15, -0.01]);
  for (const [x, y, z, d] of [[0.3, 2.14, 0.22, 0.16], [0.2, 2.2, 0.3, 0.13], [0.38, 2.2, 0.12, 0.12], [0.26, 2.08, 0.3, 0.1]] as Array<[number, number, number, number]>) {
    b.sphere(rose, d, [x, y, z], [1, 0.8, 1]);
  }
  b.sphere(leaf, 0.12, [0.1, 2.1, 0.32], [1.8, 0.3, 0.8]).rotation.y = 0.5;

  const handle = b.cylinder(wood, 1.9, 0.05, 0.05, [0.62, 0.92, 0.22]);
  handle.rotation.z = 0.1;
  handle.rotation.x = 0.1;
  b.torus(gold, 0.12, 0.03, [0.5, 0.3, 0.2]).rotation.x = Math.PI / 2;
  b.lathe(straw, [[0.04, 0], [0.14, -0.06], [0.2, -0.3], [0.12, -0.44], [0.02, -0.46]], [0.5, 0.3, 0.2], 14);

  animate(scene, body, collider, 0.045, 0.05);
  return { root, setVisible: (visible) => root.setEnabled(visible) };
}

export function buildPlayerModel(scene: Scene, collider: Mesh, height: number): CharacterModel {
  const root = new TransformNode("player-model", scene);
  root.parent = collider;
  root.position.y = -height / 2;
  blobShadow(scene, root, 0.7);
  const body = new TransformNode("player-body", scene);
  body.parent = root;
  const b = new Builder(scene, body, "player");

  const cloak = makeMaterial(scene, "player-cloak", "#3a4a86", { specular: 0.1 });
  const cloakDark = makeMaterial(scene, "player-cloak-dark", "#242e5a");
  const trim = makeMaterial(scene, "player-trim", "#9fb4ee", { emissive: "#1a2438" });
  const skin = makeMaterial(scene, "player-skin", PALETTE.skin);
  const white = makeMaterial(scene, "player-eye-white", "#f4f4f4", { emissive: "#f4f4f4", emissiveScale: 0.5 });
  const pupil = makeMaterial(scene, "player-eye-pupil", "#10101a");
  const boot = makeMaterial(scene, "player-boot", PALETTE.woodDark);
  const bag = makeMaterial(scene, "player-bag", "#6a4224");
  const gold = makeMaterial(scene, "player-buckle", PALETTE.gold, { emissive: PALETTE.gold, emissiveScale: 0.3 });
  const iron = makeMaterial(scene, "player-iron", "#1a1822");
  const flame = makeMaterial(scene, "player-flame", "#ffc060", { emissive: "#ffb347" });

  for (const side of [-1, 1]) b.sphere(boot, 0.22, [side * 0.13, 0.1, 0.08], [1, 0.7, 1.5]);
  b.lathe(cloak, [[0.5, 0.06], [0.52, 0.12], [0.46, 0.3], [0.36, 0.6], [0.28, 0.9], [0.26, 1.1], [0.3, 1.25], [0.26, 1.34]], [0, 0, 0], 28);
  b.lathe(trim, [[0.5, 0.04], [0.54, 0.07], [0.51, 0.13], [0.47, 0.13]], [0, 0, 0], 28);
  b.lathe(cloakDark, [[0.22, 1.28], [0.34, 1.34], [0.3, 1.42], [0.2, 1.42]], [0, 0, 0], 24);
  b.sphere(skin, 0.38, [0, 1.58, 0.05]);
  b.sphere(cloak, 0.56, [0, 1.62, -0.06], [1, 0.95, 1]);
  const peak = b.lathe(cloak, [[0.2, 0], [0.12, 0.16], [0.04, 0.3], [0, 0.34]], [0, 1.9, -0.1], 16);
  peak.rotation.x = -0.45;
  b.torus(cloakDark, 0.46, 0.08, [0, 1.62, 0.12]).rotation.x = Math.PI / 2 - 0.15;
  for (const side of [-1, 1]) {
    b.sphere(white, 0.12, [side * 0.085, 1.6, 0.2], [1, 1.1, 0.6]);
    b.sphere(pupil, 0.06, [side * 0.085, 1.6, 0.24], [1, 1.1, 0.6]);
    b.sphere(skin, 0.1, [side * 0.31, 0.88, 0.2]);
  }
  b.sphere(skin, 0.05, [0, 1.54, 0.23]);
  b.box(bag, [0.34, 0.38, 0.16], [0.28, 0.8, -0.22]);
  b.box(gold, [0.07, 0.07, 0.02], [0.28, 0.86, -0.31]);
  b.cylinder(iron, 0.3, 0.02, 0.02, [-0.38, 0.99, 0.22]);
  b.box(flame, [0.14, 0.2, 0.14], [-0.38, 0.72, 0.22]);
  b.box(iron, [0.18, 0.04, 0.18], [-0.38, 0.6, 0.22]);

  animate(scene, body, collider, 0.05, 0.06);
  return { root, setVisible: (visible) => root.setEnabled(visible) };
}
