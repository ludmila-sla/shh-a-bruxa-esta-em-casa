import { Config } from "../core/Config";
import type { Point3 } from "./NoiseSystem";
import { SAME_FLOOR_REACH } from "./Door";

export interface ExitPoint {
  readonly x: number;
  readonly z: number;
}

export class HidingSpot {
  private occupied = false;

  constructor(
    readonly position: Point3,
    readonly exitPoint: ExitPoint,
  ) {}

  get isOccupied(): boolean {
    return this.occupied;
  }

  canInteract(from: Point3): boolean {
    if (Math.abs(from.y - this.position.y) > SAME_FLOOR_REACH) return false;
    return Math.hypot(from.x - this.position.x, from.z - this.position.z) <= Config.player.interactDistance;
  }

  enter(): boolean {
    if (this.occupied) return false;
    this.occupied = true;
    return true;
  }

  exit(): ExitPoint | null {
    if (!this.occupied) return null;
    this.occupied = false;
    return this.exitPoint;
  }

  reset(): void {
    this.occupied = false;
  }
}
