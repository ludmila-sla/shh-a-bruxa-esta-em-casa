import { Config } from "../core/Config";

export interface Point2 {
  readonly x: number;
  readonly z: number;
}

export type WitchState = "PATRULHANDO";

export interface WitchAIOptions {
  readonly reachDistance?: number;
  readonly waitSeconds?: number;
}

export class WitchAI {
  readonly state: WitchState = "PATRULHANDO";
  private index = 0;
  private waitRemaining = 0;
  private readonly reachDistance: number;
  private readonly waitSeconds: number;

  constructor(
    private readonly waypoints: readonly Point2[],
    options: WitchAIOptions = {},
  ) {
    if (waypoints.length < 2) throw new Error("A patrulha exige ao menos 2 waypoints");
    this.reachDistance = options.reachDistance ?? Config.witch.waypointReachDistance;
    this.waitSeconds = options.waitSeconds ?? Config.witch.waypointWaitSeconds;
  }

  get targetIndex(): number {
    return this.index;
  }

  get isWaiting(): boolean {
    return this.waitRemaining > 0;
  }

  reset(): void {
    this.index = 0;
    this.waitRemaining = 0;
  }

  update(position: Point2, deltaSeconds: number): Point2 {
    if (this.waitRemaining > 0) {
      this.waitRemaining -= deltaSeconds;
      return { x: 0, z: 0 };
    }
    const target = this.waypoints[this.index]!;
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance <= this.reachDistance) {
      this.index = (this.index + 1) % this.waypoints.length;
      this.waitRemaining = this.waitSeconds;
      return { x: 0, z: 0 };
    }
    return { x: dx / distance, z: dz / distance };
  }
}
