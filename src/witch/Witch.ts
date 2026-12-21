import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Ray } from "@babylonjs/core/Culling/ray";
import "@babylonjs/core/Collisions/collisionCoordinator";
import { Config } from "../core/Config";
import { approachAngle } from "../player/Player";
import { isWithinCone } from "./Vision";
import { WitchAI, type Point2 } from "./WitchAI";

export const WITCH_HEIGHT = 1.9;
const WITCH_RADIUS = 0.4;
const TURN_RATE = 8;

export class Witch {
  readonly mesh: Mesh;
  readonly ai: WitchAI;
  private readonly start: Point2;

  constructor(scene: Scene, waypoints: readonly Point2[]) {
    this.ai = new WitchAI(waypoints);
    const start = waypoints[0]!;
    this.start = start;
    this.mesh = MeshBuilder.CreateCapsule("witch", { height: WITCH_HEIGHT, radius: WITCH_RADIUS }, scene);
    this.mesh.position = new Vector3(start.x, WITCH_HEIGHT / 2, start.z);
    this.mesh.checkCollisions = true;
    this.mesh.ellipsoid = new Vector3(WITCH_RADIUS, WITCH_HEIGHT / 2, WITCH_RADIUS);
    const material = new StandardMaterial("witch-material", scene);
    material.diffuseColor = new Color3(0.5, 0.05, 0.2);
    this.mesh.material = material;
  }

  reset(): void {
    this.ai.reset();
    this.mesh.position.set(this.start.x, WITCH_HEIGHT / 2, this.start.z);
    this.mesh.rotation.y = 0;
  }

  get position(): Point2 {
    return { x: this.mesh.position.x, z: this.mesh.position.z };
  }

  canSee(target: Mesh, targetHeightOffset = 0.5): boolean {
    const targetPoint = target.position.add(new Vector3(0, targetHeightOffset, 0));
    if (!isWithinCone(this.position, this.mesh.rotation.y, { x: targetPoint.x, z: targetPoint.z })) return false;
    const eye = new Vector3(this.mesh.position.x, Config.witch.vision.eyeHeight, this.mesh.position.z);
    const toTarget = targetPoint.subtract(eye);
    const length = toTarget.length();
    if (length === 0) return true;
    const ray = new Ray(eye, toTarget.scale(1 / length), length);
    const hit = this.mesh.getScene().pickWithRay(ray, (mesh) => mesh.checkCollisions && mesh !== this.mesh && mesh !== target);
    return !hit?.hit;
  }

  update(deltaSeconds: number): void {
    const direction = this.ai.update(this.position, deltaSeconds);
    if (direction.x === 0 && direction.z === 0) return;
    const step = Config.witch.walkSpeed * deltaSeconds;
    this.mesh.moveWithCollisions(new Vector3(direction.x * step, 0, direction.z * step));
    this.mesh.position.y = WITCH_HEIGHT / 2;
    const yaw = Math.atan2(direction.x, direction.z);
    this.mesh.rotation.y = approachAngle(this.mesh.rotation.y, yaw, TURN_RATE * deltaSeconds);
  }
}
