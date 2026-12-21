import { Config, type NoiseSource } from "../core/Config";
import type { NoiseEvent, NoiseSystem, Point3 } from "./NoiseSystem";

export const SAME_FLOOR_REACH = 2.2;

export interface SoundPlayer {
  play(sound: NoiseSource): void;
}

export class Door {
  private opened = false;

  constructor(
    readonly position: Point3,
    readonly sound: NoiseSource,
    private readonly onChange: (open: boolean) => void,
    private readonly clearance: { readonly x: number; readonly z: number } = { x: 0, z: 0 },
  ) {}

  get isOpen(): boolean {
    return this.opened;
  }

  canInteract(from: Point3): boolean {
    if (Math.abs(from.y - this.position.y) > SAME_FLOOR_REACH) return false;
    return Math.hypot(from.x - this.position.x, from.z - this.position.z) <= Config.player.interactDistance;
  }

  isBlocked(actors: readonly Point3[]): boolean {
    return actors.some((a) => Math.abs(a.x - this.position.x) < this.clearance.x && Math.abs(a.z - this.position.z) < this.clearance.z);
  }

  tryToggle(noise: NoiseSystem, audio: SoundPlayer, origin: string, time: number, actors: readonly Point3[]): NoiseEvent | null {
    if (this.opened && this.isBlocked(actors)) return null;
    return this.toggle(noise, audio, origin, time);
  }

  autoOpenFor(actor: Point3, noise: NoiseSystem, audio: SoundPlayer, origin: string, time: number): NoiseEvent | null {
    if (this.opened || !this.canInteract(actor)) return null;
    return this.toggle(noise, audio, origin, time);
  }

  reset(): void {
    if (!this.opened) return;
    this.opened = false;
    this.onChange(false);
  }

  toggle(noise: NoiseSystem, audio: SoundPlayer, origin: string, time: number): NoiseEvent {
    this.opened = !this.opened;
    this.onChange(this.opened);
    audio.play(this.sound);
    return noise.record(this.position, this.sound, origin, time);
  }
}
