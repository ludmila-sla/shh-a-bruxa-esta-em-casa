import { Config } from "../core/Config";
import type { ActionState, MoveAxes } from "../input/InputManager";

export interface MoveVector {
  readonly x: number;
  readonly z: number;
}

export function computeMoveVector(axes: MoveAxes, cameraAlpha: number, speed: number, deltaSeconds: number): MoveVector {
  const forwardX = -Math.cos(cameraAlpha);
  const forwardZ = -Math.sin(cameraAlpha);
  const rightX = forwardZ;
  const rightZ = -forwardX;
  const distance = speed * deltaSeconds;
  return {
    x: (rightX * axes.x + forwardX * axes.z) * distance,
    z: (rightZ * axes.x + forwardZ * axes.z) * distance,
  };
}

export function selectSpeed(state: ActionState): number {
  if (state.crouch) return Config.player.crouchSpeed;
  if (state.run) return Config.player.runSpeed;
  return Config.player.walkSpeed;
}

export interface MovablePlayer {
  move(vector: MoveVector, deltaSeconds: number): void;
}

export interface MoveInput {
  getState(): ActionState;
  getMoveAxes(): MoveAxes;
  endFrame(): void;
}

export class PlayerController {
  constructor(
    private readonly player: MovablePlayer,
    private readonly input: MoveInput,
    private readonly getCameraAlpha: () => number,
    private readonly getSpeedScale: () => number = () => 1,
  ) {}

  /** Move o jogador e devolve a distância que ele tentou percorrer. */
  update(deltaSeconds: number): number {
    const vector = computeMoveVector(
      this.input.getMoveAxes(),
      this.getCameraAlpha(),
      selectSpeed(this.input.getState()) * this.getSpeedScale(),
      deltaSeconds,
    );
    this.player.move(vector, deltaSeconds);
    this.input.endFrame();
    return Math.hypot(vector.x, vector.z);
  }
}
