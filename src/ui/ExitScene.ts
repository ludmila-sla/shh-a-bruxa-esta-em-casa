import type { Scene } from "@babylonjs/core/scene";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import type { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import type { Facade, Interior } from "../world/mansion/Interior";

export const EXIT_SECONDS = 8;
const SKIP_AFTER = 0.8;
const FADE_SECONDS = 0.9;
const DOOR_OPEN_AT = 0.4;
const DOOR_OPEN_SECONDS = 1.1;
const DOOR_OPEN_ANGLE = 1.9;
const DOOR_WIDTH = 2.4;
const DOOR_HEIGHT = 2.6;
const WALK_AT = 1.2;
const WALK_SECONDS = 6;
const DOOR = { x: 18, y: 0.45, z: 27.35 };
const PATH_HALF_WIDTH = 2.4;
const GATE_Z = 39;
const STEPS_END_Z = 29.6;
const FOG_OUTSIDE = 0.008;
const AMBIENT_OUTSIDE = 1.6;
const MOON_OUTSIDE = 1.1;
const FRONT_TREES_Z = 30;

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ExitFrame {
  readonly actor: Point;
  readonly walking: boolean;
  readonly eye: Point;
  readonly target: Point;
  readonly fade: number;
  readonly door: number;
}

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

const mix = (a: Point, b: Point, k: number): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });

export function exitFrame(seconds: number): ExitFrame {
  const walk = Math.min(1, Math.max(0, (seconds - WALK_AT) / WALK_SECONDS));
  const z = DOOR.z + (GATE_Z - DOOR.z) * walk;
  const step = Math.min(1, (z - DOOR.z) / (STEPS_END_Z - DOOR.z));
  const pull = smooth((seconds - 1) / 5.5);
  return {
    actor: { x: DOOR.x, y: DOOR.y * (1 - step), z },
    walking: seconds >= WALK_AT && walk < 1,
    eye: mix({ x: 19.8, y: 2.1, z: 34.5 }, { x: 27, y: 10, z: 66 }, pull),
    target: mix({ x: 18, y: 1.6, z: 27.5 }, { x: 18, y: 9, z: 22 }, pull),
    fade: 1 - Math.min(1, seconds / FADE_SECONDS),
    door: smooth((seconds - DOOR_OPEN_AT) / DOOR_OPEN_SECONDS) * DOOR_OPEN_ANGLE,
  };
}

interface Saved {
  readonly camera: Camera | null;
  readonly fog: number;
  readonly ambient: number;
  readonly moon: number;
  readonly moonDirection: Vector3;
}

interface Doorway {
  readonly root: TransformNode;
  readonly leaves: readonly TransformNode[];
}

function makeDoorway(scene: Scene): Doorway {
  const root = new TransformNode("exit-door", scene);
  const paint = (name: string, diffuse: string, emissive: string): StandardMaterial => {
    const material = new StandardMaterial(name, scene);
    material.diffuseColor = Color3.FromHexString(diffuse);
    material.emissiveColor = Color3.FromHexString(emissive);
    material.specularColor = Color3.Black();
    return material;
  };
  const inside = MeshBuilder.CreateBox("exit-inside", { width: DOOR_WIDTH, height: DOOR_HEIGHT, depth: 0.02 }, scene);
  inside.material = paint("exit-inside", "#000000", "#7a4418");
  inside.position.set(DOOR.x, DOOR.y + DOOR_HEIGHT / 2, 27.16);
  inside.parent = root;
  const wood = paint("exit-wood", "#4a2414", "#140905");
  const iron = paint("exit-iron", "#22222a", "#000000");
  const leaves = [-1, 1].map((side) => {
    const hinge = new TransformNode("exit-hinge", scene);
    hinge.parent = root;
    hinge.position.set(DOOR.x + (side * DOOR_WIDTH) / 2, DOOR.y, 27.22);
    const leaf = MeshBuilder.CreateBox("exit-leaf", { width: DOOR_WIDTH / 2, height: DOOR_HEIGHT, depth: 0.08 }, scene);
    leaf.material = wood;
    leaf.position.set((-side * DOOR_WIDTH) / 4, DOOR_HEIGHT / 2, 0);
    leaf.parent = hinge;
    for (const y of [-0.8, 0.8]) {
      const band = MeshBuilder.CreateBox("exit-band", { width: DOOR_WIDTH / 2 - 0.1, height: 0.1, depth: 0.12 }, scene);
      band.material = iron;
      band.position.y = y;
      band.parent = leaf;
    }
    return hinge;
  });
  for (const mesh of root.getChildMeshes()) mesh.isPickable = false;
  root.setEnabled(false);
  return { root, leaves };
}

export class ExitScene {
  private readonly camera: FreeCamera;
  private readonly shade: HTMLDivElement;
  private readonly caption: HTMLDivElement;
  private saved: Saved | null = null;
  private hidden: { setEnabled(enabled: boolean): void }[] = [];
  private facade: Facade | null = null;
  private doorway: Doorway | null = null;
  private time = 0;
  private running = false;

  constructor(
    private readonly scene: Scene,
    parent: HTMLElement,
    onSkip: () => void,
  ) {
    this.camera = new FreeCamera("exit-camera", Vector3.Zero(), scene, false);
    this.camera.minZ = 0.1;
    this.shade = parent.ownerDocument.createElement("div");
    this.shade.id = "exit-scene";
    this.shade.style.cssText = "position:fixed;inset:0;z-index:25;display:none;touch-action:none;";
    const black = parent.ownerDocument.createElement("div");
    black.style.cssText = "position:absolute;inset:0;background:#000;pointer-events:none;";
    this.caption = parent.ownerDocument.createElement("div");
    this.caption.style.cssText =
      "position:absolute;left:0;right:0;bottom:max(24px,env(safe-area-inset-bottom));text-align:center;color:#f3e6ff;font:italic 18px Georgia,serif;text-shadow:0 0 8px #000,0 0 2px #000;pointer-events:none;";
    this.shade.append(black, this.caption);
    this.shade.addEventListener("pointerdown", () => onSkip());
    parent.append(this.shade);
  }

  get active(): boolean {
    return this.saved !== null;
  }

  get playing(): boolean {
    return this.running;
  }

  get skippable(): boolean {
    return this.running && this.time >= SKIP_AFTER;
  }

  start(facade: Facade, interior: Interior | null, hint: string): ExitFrame {
    this.stop();
    const ambient = this.scene.getLightByName("ambient");
    const moon = this.scene.getLightByName("moon") as DirectionalLight | null;
    this.saved = {
      camera: this.scene.activeCamera,
      fog: this.scene.fogDensity,
      ambient: ambient?.intensity ?? 0,
      moon: moon?.intensity ?? 0,
      moonDirection: moon?.direction.clone() ?? Vector3.Zero(),
    };
    this.scene.fogDensity = FOG_OUTSIDE;
    if (ambient) ambient.intensity = AMBIENT_OUTSIDE;
    if (moon) {
      moon.intensity = MOON_OUTSIDE;
      moon.direction.set(-0.45, -0.6, -0.65);
    }
    interior?.show([]);
    const house = [this.scene.getTransformNodeByName("mansion"), this.scene.getTransformNodeByName("furnishing")];
    const trees = this.scene.meshes.filter((mesh) => mesh.name.startsWith("tree-") && mesh.position.z > FRONT_TREES_Z);
    const decor = this.scene.transformNodes.filter(
      (node) => node.name.startsWith("garden-") && !node.name.endsWith("-flip") && Math.abs(node.position.x - DOOR.x) < PATH_HALF_WIDTH,
    );
    this.hidden = [...house, ...trees, ...decor].filter((node) => node !== null && node.isEnabled(false)) as { setEnabled(enabled: boolean): void }[];
    for (const node of this.hidden) node.setEnabled(false);
    this.facade = facade;
    facade.setVisible(true);
    this.doorway ??= makeDoorway(this.scene);
    this.doorway.root.setEnabled(true);
    this.caption.textContent = hint;
    this.shade.style.display = "block";
    this.scene.activeCamera = this.camera;
    this.time = 0;
    this.running = true;
    return this.apply();
  }

  update(dt: number): ExitFrame {
    this.time = Math.min(EXIT_SECONDS, this.time + dt);
    return this.apply();
  }

  get done(): boolean {
    return this.time >= EXIT_SECONDS;
  }

  finish(): ExitFrame {
    this.time = EXIT_SECONDS;
    const frame = this.apply();
    this.running = false;
    this.shade.style.display = "none";
    return frame;
  }

  stop(): void {
    const saved = this.saved;
    if (!saved) return;
    this.saved = null;
    this.running = false;
    this.shade.style.display = "none";
    this.scene.activeCamera = saved.camera;
    this.scene.fogDensity = saved.fog;
    const ambient = this.scene.getLightByName("ambient");
    if (ambient) ambient.intensity = saved.ambient;
    const moon = this.scene.getLightByName("moon") as DirectionalLight | null;
    if (moon) {
      moon.intensity = saved.moon;
      moon.direction.copyFrom(saved.moonDirection);
    }
    for (const node of this.hidden) node.setEnabled(true);
    this.hidden = [];
    this.facade?.setVisible(false);
    this.doorway?.root.setEnabled(false);
  }

  private apply(): ExitFrame {
    const frame = exitFrame(this.time);
    this.camera.position.set(frame.eye.x, frame.eye.y, frame.eye.z);
    this.camera.setTarget(new Vector3(frame.target.x, frame.target.y, frame.target.z));
    (this.shade.firstChild as HTMLElement).style.opacity = frame.fade.toFixed(2);
    this.doorway?.leaves.forEach((leaf, i) => (leaf.rotation.y = (i === 0 ? -1 : 1) * frame.door));
    return frame;
  }
}
