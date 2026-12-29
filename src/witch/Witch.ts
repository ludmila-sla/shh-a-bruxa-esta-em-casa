import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { Ray } from "@babylonjs/core/Culling/ray";
import { Config } from "../core/Config";
import { approachAngle } from "../player/Player";
import type { CharacterView } from "../art/CharacterModel";
import { MODEL_YAW_OFFSET } from "../art/CharacterModel";
import { NEUTRAL_POSE } from "../art/Animation";
import type { Cell, MansionGrid } from "../world/mansion/Grid";
import { WITCH_ROUTINE, WITCH_START } from "../world/mansion/Layout";
import { Navigator } from "./Navigator";
import { isWithinCone } from "./Vision";
import { WitchBrain, type BrainOutput, type HideCell, type Perception, type WitchState } from "./WitchBrain";

export const WITCH_HEIGHT = 1.9;
const WITCH_RADIUS = 0.4;
const TURN_RATE = 8;
const LOOK_SWEEP = 1.1;

export interface PlayerSight {
  readonly mesh: Mesh;
  readonly hidden: boolean;
}

export class Witch {
  readonly mesh: Mesh;
  readonly brain: WitchBrain;
  private readonly nav: Navigator;
  private view: CharacterView | null = null;
  private feetY: number;
  private lookClock = 0;
  private arrived = false;
  private lastOutput: BrainOutput | null = null;
  cell: Cell = { ...WITCH_START };

  constructor(
    scene: Scene,
    private readonly grid: MansionGrid,
    hides: readonly HideCell[],
  ) {
    this.nav = new Navigator(grid);
    this.brain = new WitchBrain(WITCH_ROUTINE, hides, (a, b) => grid.path(a, b)?.distance ?? Number.POSITIVE_INFINITY);
    const start = grid.cellPoint(WITCH_START);
    this.feetY = start.y;
    this.mesh = MeshBuilder.CreateCapsule("witch", { height: WITCH_HEIGHT, radius: WITCH_RADIUS }, scene);
    this.mesh.position.set(start.x, start.y + WITCH_HEIGHT / 2, start.z);
    this.mesh.isVisible = false;
    this.mesh.isPickable = false;
    this.mesh.checkCollisions = false;
  }

  get state(): WitchState {
    return this.brain.state;
  }

  get position(): { x: number; z: number } {
    return { x: this.mesh.position.x, z: this.mesh.position.z };
  }

  get floorY(): number {
    return this.feetY;
  }

  get output(): BrainOutput | null {
    return this.lastOutput;
  }

  attachModel(view: CharacterView): void {
    this.view = view;
    view.root.parent = this.mesh;
    view.root.position.set(0, -WITCH_HEIGHT / 2, 0);
    view.root.rotation.y = MODEL_YAW_OFFSET;
  }

  reset(): void {
    this.brain.reset();
    this.nav.reset();
    const start = this.grid.cellPoint(WITCH_START);
    this.feetY = start.y;
    this.mesh.position.set(start.x, start.y + WITCH_HEIGHT / 2, start.z);
    this.mesh.rotation.y = 0;
    this.cell = { ...WITCH_START };
    this.lastOutput = null;
    this.arrived = false;
  }

  canSee(target: PlayerSight, scale = 1, targetHeightOffset = 0.5): boolean {
    if (target.hidden) return false;
    const targetPoint = target.mesh.position.add(new Vector3(0, targetHeightOffset, 0));
    if (Math.abs(targetPoint.y - this.mesh.position.y) > 2.2) return false;
    const params = { ...Config.witch.vision, distance: Config.witch.vision.distance * scale };
    if (!isWithinCone(this.position, this.mesh.rotation.y, { x: targetPoint.x, z: targetPoint.z }, params)) return false;
    return this.hasClearLine(target.mesh, targetHeightOffset);
  }

  hasClearLine(target: Mesh, targetHeightOffset = 0.5): boolean {
    const eye = new Vector3(this.mesh.position.x, this.feetY + Config.witch.vision.eyeHeight, this.mesh.position.z);
    const toTarget = target.position.add(new Vector3(0, targetHeightOffset, 0)).subtract(eye);
    const length = toTarget.length();
    if (length === 0) return true;
    const ray = new Ray(eye, toTarget.scale(1 / length), length);
    const hit = this.mesh.getScene().pickWithRay(ray, (mesh) => mesh.metadata?.opaque === true && mesh !== this.mesh && mesh !== target);
    return !hit?.hit;
  }

  follow(pose: { x: number; y: number; z: number; yaw: number }, moving: boolean, chasing: boolean, dt: number): void {
    this.feetY = pose.y;
    this.mesh.position.set(pose.x, pose.y + WITCH_HEIGHT / 2, pose.z);
    this.mesh.rotation.y = pose.yaw;
    this.view?.setPose({ ...NEUTRAL_POSE, moving, running: chasing });
    this.view?.update(dt);
  }

  place(x: number, feetY: number, z: number, yaw: number): void {
    this.cell = this.grid.cellAt(x, z, feetY) ?? this.cell;
    this.feetY = feetY;
    this.arrived = false;
    this.nav.reset();
    this.mesh.position.set(x, feetY + WITCH_HEIGHT / 2, z);
    this.mesh.rotation.y = yaw;
  }

  update(dt: number, perception: Perception): BrainOutput {
    const pose = { x: this.mesh.position.x, z: this.mesh.position.z, feetY: this.feetY };
    const out = this.brain.update(dt, this.cell, this.arrived, perception);
    const step = this.nav.step(pose, out.goal, out.stand, out.speed, dt);
    this.cell = step.cell;
    this.arrived = step.arrived;
    this.mesh.position.set(step.x, step.feetY + WITCH_HEIGHT / 2, step.z);
    this.feetY = step.feetY;
    if (step.yaw !== null) {
      this.mesh.rotation.y = approachAngle(this.mesh.rotation.y, step.yaw, TURN_RATE * dt);
      this.lookClock = 0;
    } else if (step.arrived && out.look) {
      const yaw = Math.atan2(out.look.x - step.x, out.look.z - step.z);
      this.mesh.rotation.y = approachAngle(this.mesh.rotation.y, yaw, TURN_RATE * dt);
    } else if (out.lookAround) {
      this.lookClock += dt;
      this.mesh.rotation.y += Math.sin(this.lookClock * LOOK_SWEEP) * dt * 1.4;
    }
    this.view?.setPose({
      ...NEUTRAL_POSE,
      moving: step.moving,
      running: out.state === "PERSEGUINDO",
      activity: step.moving ? null : out.activity,
    });
    this.view?.update(dt);
    this.lastOutput = out;
    return out;
  }
}
