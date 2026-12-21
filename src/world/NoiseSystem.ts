import { Config, type NoiseLevel, type NoiseSource } from "../core/Config";

const FLOOR_STEP = 3.4;

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface NoiseEvent {
  readonly position: Point3;
  readonly source: NoiseSource;
  readonly level: NoiseLevel;
  readonly intensity: number;
  readonly radius: number;
  readonly time: number;
  readonly origin: string;
}

export class NoiseSystem {
  private events: NoiseEvent[] = [];

  record(position: Point3, source: NoiseSource, origin: string, time: number): NoiseEvent {
    const level = Config.noise.sources[source];
    const event: NoiseEvent = {
      position: { x: position.x, y: position.y, z: position.z },
      source,
      level,
      intensity: Config.noise.intensity[level],
      radius: Config.noise.radius[level],
      time,
      origin,
    };
    this.events.push(event);
    return event;
  }

  prune(now: number): void {
    this.events = this.events.filter((event) => now - event.time <= Config.noise.lifetimeSeconds);
  }

  recent(now: number, limit: number = Config.noise.hudMaxEntries): NoiseEvent[] {
    this.prune(now);
    return this.events.slice(-limit).reverse();
  }

  audibleAt(position: Point3, now: number): NoiseEvent[] {
    this.prune(now);
    return this.events.filter((event) => {
      if (event.intensity < Config.noise.investigateThreshold) return false;
      const dx = event.position.x - position.x;
      const dz = event.position.z - position.z;
      const floors = Math.abs(event.position.y - position.y) / FLOOR_STEP;
      const penalty = Math.round(floors) * Config.stealth.floorNoisePenalty;
      return Math.hypot(dx, dz) + penalty <= event.radius;
    });
  }

  clear(): void {
    this.events = [];
  }
}
