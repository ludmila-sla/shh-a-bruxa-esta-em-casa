import { describe, expect, it } from "vitest";
import { Config } from "../core/Config";
import type { ActionState } from "../input/InputManager";
import { computeMoveVector, PlayerController, selectSpeed } from "./PlayerController";
import { approachAngle } from "./Player";

const CAMERA_LOOKING_PLUS_Z = -Math.PI / 2;

function state(overrides: Partial<ActionState>): ActionState {
  return {
    moveForward: false,
    moveBackward: false,
    moveLeft: false,
    moveRight: false,
    run: false,
    crouch: false,
    interact: false,
    lantern: false,
    ...overrides,
  };
}

describe("computeMoveVector", () => {
  it("frente anda na direção em que a câmera olha", () => {
    const v = computeMoveVector({ x: 0, z: 1 }, CAMERA_LOOKING_PLUS_Z, 2, 1);
    expect(v.x).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(2);
  });

  it("direita fica à direita da câmera", () => {
    const v = computeMoveVector({ x: 1, z: 0 }, CAMERA_LOOKING_PLUS_Z, 2, 1);
    expect(v.x).toBeCloseTo(2);
    expect(v.z).toBeCloseTo(0);
  });

  it("gira junto com a câmera", () => {
    const v = computeMoveVector({ x: 0, z: 1 }, Math.PI, 1, 1);
    expect(v.x).toBeCloseTo(1);
    expect(v.z).toBeCloseTo(0);
  });

  it("escala com velocidade e tempo; sem entrada não move", () => {
    const v = computeMoveVector({ x: 0, z: 1 }, CAMERA_LOOKING_PLUS_Z, 2, 0.5);
    expect(v.z).toBeCloseTo(1);
    const idle = computeMoveVector({ x: 0, z: 0 }, 1.23, 5, 1);
    expect(Math.abs(idle.x) + Math.abs(idle.z)).toBe(0);
  });
});

describe("selectSpeed", () => {
  it("escolhe caminhar, correr e agachar; agachar vence correr", () => {
    expect(selectSpeed(state({}))).toBe(Config.player.walkSpeed);
    expect(selectSpeed(state({ run: true }))).toBe(Config.player.runSpeed);
    expect(selectSpeed(state({ crouch: true }))).toBe(Config.player.crouchSpeed);
    expect(selectSpeed(state({ run: true, crouch: true }))).toBe(Config.player.crouchSpeed);
  });
});

describe("PlayerController", () => {
  it("move o jogador e fecha o quadro de entrada", () => {
    const moves: Array<{ x: number; z: number }> = [];
    let ended = 0;
    const controller = new PlayerController(
      { move: (vector) => moves.push(vector) },
      {
        getState: () => state({ moveForward: true }),
        getMoveAxes: () => ({ x: 0, z: 1 }),
        endFrame: () => ended++,
      },
      () => CAMERA_LOOKING_PLUS_Z,
    );
    controller.update(1);
    expect(moves[0]?.z).toBeCloseTo(Config.player.walkSpeed);
    expect(ended).toBe(1);
  });
});

describe("approachAngle", () => {
  it("toma o caminho mais curto pela volta", () => {
    const next = approachAngle(Math.PI - 0.1, -Math.PI + 0.1, 1);
    expect(Math.cos(next)).toBeCloseTo(Math.cos(-Math.PI + 0.1));
  });
});

describe("TEST-055 velocidade por personagem", () => {
  it("multiplica a velocidade e devolve o quanto tentou andar", () => {
    const moves: Array<{ x: number; z: number }> = [];
    const controller = new PlayerController(
      { move: (vector) => moves.push(vector) },
      { getState: () => state({ moveForward: true }), getMoveAxes: () => ({ x: 0, z: 1 }), endFrame: () => undefined },
      () => CAMERA_LOOKING_PLUS_Z,
      () => 1.15,
    );
    expect(controller.update(1)).toBeCloseTo(Config.player.walkSpeed * 1.15);
    expect(moves[0]?.z).toBeCloseTo(Config.player.walkSpeed * 1.15);
  });
});
