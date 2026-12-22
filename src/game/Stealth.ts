import { Config, type NoiseSource } from "../core/Config";

export interface Movement {
  readonly moving: boolean;
  readonly crouching: boolean;
  readonly running: boolean;
}

export function visionScale(movement: Pick<Movement, "crouching" | "running">): number {
  if (movement.crouching) return Config.stealth.crouchVisionScale;
  if (movement.running) return Config.stealth.runVisionScale;
  return 1;
}

export function footstepSource(movement: Movement): NoiseSource | null {
  if (!movement.moving) return null;
  if (movement.crouching) return "crouchWalk";
  return movement.running ? "run" : "walk";
}

/** Passo abafado: um nível abaixo na tabela de ruído. */
export function muffle(source: NoiseSource): NoiseSource {
  if (source === "run") return "walk";
  if (source === "walk") return "crouchWalk";
  return source;
}

/** Acumula o tempo de movimento e informa quando um passo soa. */
export class FootstepClock {
  private elapsed = 0;

  reset(): void {
    this.elapsed = 0;
  }

  tick(movement: Movement, dt: number): NoiseSource | null {
    const source = footstepSource(movement);
    if (!source) {
      this.elapsed = 0;
      return null;
    }
    this.elapsed += dt;
    const interval = movement.running ? Config.stealth.footstepInterval * 0.7 : Config.stealth.footstepInterval;
    if (this.elapsed < interval) return null;
    this.elapsed = 0;
    return source;
  }
}
