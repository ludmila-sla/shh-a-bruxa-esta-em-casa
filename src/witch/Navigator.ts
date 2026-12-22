import { Config } from "../core/Config";
import type { Cell, MansionGrid } from "../world/mansion/Grid";
import { CELL } from "../world/mansion/Layout";

export interface NavPose {
  readonly x: number;
  readonly z: number;
  readonly feetY: number;
}

export interface NavStep {
  readonly x: number;
  readonly z: number;
  readonly feetY: number;
  readonly yaw: number | null;
  readonly arrived: boolean;
  readonly moving: boolean;
  readonly cell: Cell;
}

const ARRIVE_DISTANCE = 0.3;
const WAYPOINT_DISTANCE = 0.2;
const STUCK_PROGRESS = 0.05;

const sameCell = (a: Cell, b: Cell): boolean => a.floor === b.floor && a.c === b.c && a.r === b.r;

/** Caminha por células da grade da mansão, seguindo o menor caminho até a meta. */
export class Navigator {
  private cells: readonly Cell[] = [];
  private goalCell: Cell | null = null;
  private lastCell: Cell | null = null;
  private stuckFor = 0;
  private stuckFrom = { x: 0, z: 0 };

  constructor(private readonly grid: MansionGrid) {}

  reset(): void {
    this.cells = [];
    this.goalCell = null;
    this.lastCell = null;
    this.stuckFor = 0;
  }

  step(pose: NavPose, goal: Cell | null, target: { x: number; z: number } | null, speed: number, dt: number): NavStep {
    const found = this.grid.cellAt(pose.x, pose.z, pose.feetY);
    const cell = found ?? this.lastCell ?? { floor: 0, c: 0, r: 0 };
    this.lastCell = cell;
    if (!goal) return { x: pose.x, z: pose.z, feetY: pose.feetY, yaw: null, arrived: false, moving: false, cell };

    let aim: { x: number; z: number };
    let arrived = false;
    if (sameCell(cell, goal)) {
      aim = target ?? this.grid.cellPoint(goal);
      arrived = Math.hypot(aim.x - pose.x, aim.z - pose.z) <= ARRIVE_DISTANCE;
    } else {
      aim = this.nextPoint(cell, goal, pose);
    }

    const dx = aim.x - pose.x;
    const dz = aim.z - pose.z;
    const distance = Math.hypot(dx, dz);
    if (arrived || distance < 1e-4) return { x: pose.x, z: pose.z, feetY: pose.feetY, yaw: null, arrived, moving: false, cell };

    const advance = Math.min(distance, speed * dt);
    let x = pose.x + (dx / distance) * advance;
    let z = pose.z + (dz / distance) * advance;
    this.trackStuck(x, z, dt);
    if (this.stuckFor >= Config.witch.stuckSeconds) {
      const p = this.grid.cellPoint(cell);
      x = p.x;
      z = p.z;
      this.stuckFor = 0;
      this.cells = [];
    }
    const ground = this.grid.groundHeightAt(x, z, pose.feetY);
    if (ground === null) return { x: pose.x, z: pose.z, feetY: pose.feetY, yaw: null, arrived, moving: false, cell };
    return { x, z, feetY: ground, yaw: Math.atan2(dx, dz), arrived, moving: true, cell };
  }

  private trackStuck(x: number, z: number, dt: number): void {
    if (Math.hypot(x - this.stuckFrom.x, z - this.stuckFrom.z) > STUCK_PROGRESS) {
      this.stuckFrom = { x, z };
      this.stuckFor = 0;
    } else {
      this.stuckFor += dt;
    }
  }

  private nextPoint(cell: Cell, goal: Cell, pose: NavPose): { x: number; z: number } {
    const goalChanged = !this.goalCell || !sameCell(this.goalCell, goal);
    let index = this.cells.findIndex((c) => sameCell(c, cell));
    if (goalChanged || index < 0) {
      this.goalCell = goal;
      this.cells = this.grid.path(cell, goal)?.cells ?? [];
      index = 0;
    }
    const next = this.cells[index + 1];
    if (!next) return this.grid.cellPoint(cell);
    const point = this.grid.cellPoint(next);
    const here = this.grid.cellPoint(cell);
    if (Math.hypot(here.x - pose.x, here.z - pose.z) > WAYPOINT_DISTANCE && Math.hypot(point.x - pose.x, point.z - pose.z) > CELL * 1.1) return here;
    return point;
  }
}
