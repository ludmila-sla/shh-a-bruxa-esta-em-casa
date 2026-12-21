import type { MoveAxes } from "./InputManager";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface JoystickConfig {
  readonly radius: number;
  readonly deadZone: number;
}

export const DEFAULT_JOYSTICK: JoystickConfig = { radius: 56, deadZone: 0.15 };

export function joystickAxes(center: Point, point: Point, config: JoystickConfig = DEFAULT_JOYSTICK): MoveAxes {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const distance = Math.hypot(dx, dy);
  if (config.radius <= 0 || distance === 0) return { x: 0, z: 0 };
  const deflection = Math.min(distance / config.radius, 1);
  if (deflection < config.deadZone) return { x: 0, z: 0 };
  const scaled = (deflection - config.deadZone) / (1 - config.deadZone);
  return { x: (dx / distance) * scaled, z: (-dy / distance) * scaled };
}

export class VirtualJoystick {
  private origin: Point | undefined;
  private current: MoveAxes = { x: 0, z: 0 };

  constructor(private readonly config: JoystickConfig = DEFAULT_JOYSTICK) {}

  get active(): boolean {
    return this.origin !== undefined;
  }

  get center(): Point | undefined {
    return this.origin;
  }

  get axes(): MoveAxes {
    return this.current;
  }

  begin(point: Point): void {
    this.origin = point;
    this.current = { x: 0, z: 0 };
  }

  move(point: Point): MoveAxes {
    if (!this.origin) return this.current;
    this.current = joystickAxes(this.origin, point, this.config);
    return this.current;
  }

  end(): void {
    this.origin = undefined;
    this.current = { x: 0, z: 0 };
  }
}
