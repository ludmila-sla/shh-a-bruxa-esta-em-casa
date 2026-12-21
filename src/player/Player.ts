import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import "@babylonjs/core/Collisions/collisionCoordinator";
import type { MoveVector } from "./PlayerController";

export const PLAYER_HEIGHT = 1.8;
export const PLAYER_RADIUS = 0.4;
const TURN_RATE = 12;

export type SurfaceFn = (x: number, z: number, feetY: number) => number | null;

export interface Spot {
  readonly x: number;
  readonly y?: number;
  readonly z: number;
}

export class Player {
  readonly mesh: Mesh;
  surface: SurfaceFn | null = null;
  moving = false;
  readonly cameraFocus: TransformNode;
  private readonly nose: Mesh;
  private hiddenState = false;

  constructor(scene: Scene, start: Spot) {
    this.mesh = MeshBuilder.CreateCapsule("player", { height: PLAYER_HEIGHT, radius: PLAYER_RADIUS }, scene);
    this.mesh.position = new Vector3(start.x, (start.y ?? 0) + PLAYER_HEIGHT / 2, start.z);
    this.mesh.checkCollisions = true;
    this.mesh.ellipsoid = new Vector3(PLAYER_RADIUS, PLAYER_HEIGHT / 2, PLAYER_RADIUS);

    const material = new StandardMaterial("player-material", scene);
    material.diffuseColor = new Color3(0.85, 0.8, 0.9);
    this.mesh.material = material;

    const nose = MeshBuilder.CreateBox("player-nose", { width: 0.25, height: 0.2, depth: 0.3 }, scene);
    this.nose = nose;
    nose.parent = this.mesh;
    nose.position = new Vector3(0, 0.5, PLAYER_RADIUS);
    nose.isPickable = false;
    const noseMaterial = new StandardMaterial("player-nose-material", scene);
    noseMaterial.diffuseColor = new Color3(0.9, 0.5, 0.2);
    nose.material = noseMaterial;

    this.cameraFocus = new TransformNode("player-camera-focus", scene);
    this.cameraFocus.parent = this.mesh;
    this.cameraFocus.position = new Vector3(0, 0.5, 0);
  }

  get isHidden(): boolean {
    return this.hiddenState;
  }

  hideCollider(): void {
    this.mesh.isVisible = false;
    this.nose.isVisible = false;
  }

  get feetY(): number {
    return this.mesh.position.y - PLAYER_HEIGHT / 2;
  }

  hideAt(point: Spot): void {
    this.hiddenState = true;
    this.mesh.checkCollisions = false;
    this.mesh.isVisible = false;
    this.nose.isVisible = false;
    this.mesh.position.set(point.x, (point.y ?? this.feetY) + PLAYER_HEIGHT / 2, point.z);
  }

  revealAt(point: Spot): void {
    this.hiddenState = false;
    this.mesh.position.set(point.x, (point.y ?? this.feetY) + PLAYER_HEIGHT / 2, point.z);
    this.mesh.checkCollisions = true;
    this.mesh.isVisible = true;
    this.nose.isVisible = true;
  }

  reset(spawn: Spot): void {
    this.revealAt(spawn);
    this.mesh.rotation.y = 0;
  }

  move(vector: MoveVector, deltaSeconds: number): void {
    this.moving = vector.x !== 0 || vector.z !== 0;
    if (!this.moving) return;
    const before = this.mesh.position.clone();
    const feet = this.feetY;
    this.mesh.moveWithCollisions(new Vector3(vector.x, 0, vector.z));
    const ground = this.surface ? this.surface(this.mesh.position.x, this.mesh.position.z, feet) : feet;
    if (ground === null) this.mesh.position.copyFrom(before);
    else this.mesh.position.y = ground + PLAYER_HEIGHT / 2;
    const targetYaw = Math.atan2(vector.x, vector.z);
    this.mesh.rotation.y = approachAngle(this.mesh.rotation.y, targetYaw, TURN_RATE * deltaSeconds);
  }
}

export function approachAngle(current: number, target: number, factor: number): number {
  const twoPi = Math.PI * 2;
  let difference = (target - current) % twoPi;
  if (difference > Math.PI) difference -= twoPi;
  if (difference < -Math.PI) difference += twoPi;
  return current + difference * Math.min(1, factor);
}
