import { describe, expect, it } from "vitest";
import {
  actionForKey,
  computeMoveAxes,
  InputManager,
  type InputAction,
  type KeyEventLike,
  type KeyTarget,
} from "./InputManager";

class FakeTarget implements KeyTarget {
  private readonly handlers = new Map<string, Set<(event: KeyEventLike) => void>>();

  addEventListener(type: string, listener: (event: KeyEventLike) => void): void {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: (event: KeyEventLike) => void): void {
    this.handlers.get(type)?.delete(listener);
  }

  fire(type: "keydown" | "keyup" | "blur", code = "", extra: Partial<KeyEventLike> = {}): void {
    for (const handler of this.handlers.get(type) ?? []) handler({ code, ...extra });
  }

  count(type: string): number {
    return this.handlers.get(type)?.size ?? 0;
  }
}

function setup() {
  const target = new FakeTarget();
  const input = new InputManager();
  input.attach(target);
  const events: Array<[InputAction, boolean]> = [];
  input.onChange((action, active) => events.push([action, active]));
  return { target, input, events };
}

describe("actionForKey", () => {
  it("mapeia teclas conhecidas e ignora desconhecidas", () => {
    expect(actionForKey("KeyW")).toBe("moveForward");
    expect(actionForKey("ArrowLeft")).toBe("moveLeft");
    expect(actionForKey("KeyE")).toBe("interact");
    expect(actionForKey("KeyZ")).toBeUndefined();
    expect(actionForKey("toString")).toBeUndefined();
  });
});

describe("InputManager", () => {
  it("ativa e desativa ações ao pressionar e soltar", () => {
    const { target, input, events } = setup();
    target.fire("keydown", "KeyW");
    expect(input.isActive("moveForward")).toBe(true);
    target.fire("keyup", "KeyW");
    expect(input.isActive("moveForward")).toBe(false);
    expect(events).toEqual([
      ["moveForward", true],
      ["moveForward", false],
    ]);
  });

  it("mantém a ação ativa enquanto outra tecla da mesma ação estiver pressionada", () => {
    const { target, input, events } = setup();
    target.fire("keydown", "KeyW");
    target.fire("keydown", "ArrowUp");
    target.fire("keyup", "KeyW");
    expect(input.isActive("moveForward")).toBe(true);
    target.fire("keyup", "ArrowUp");
    expect(input.isActive("moveForward")).toBe(false);
    expect(events).toEqual([
      ["moveForward", true],
      ["moveForward", false],
    ]);
  });

  it("ignora repetição de keydown e teclas não mapeadas", () => {
    const { target, events } = setup();
    target.fire("keydown", "KeyD");
    target.fire("keydown", "KeyD");
    target.fire("keydown", "KeyZ");
    expect(events).toEqual([["moveRight", true]]);
  });

  it("wasPressed vale só até endFrame", () => {
    const { target, input } = setup();
    target.fire("keydown", "KeyE");
    expect(input.wasPressed("interact")).toBe(true);
    input.endFrame();
    expect(input.wasPressed("interact")).toBe(false);
    expect(input.isActive("interact")).toBe(true);
  });

  it("segunda tecla da mesma ação não repete wasPressed (REV-001)", () => {
    const { target, input } = setup();
    target.fire("keydown", "KeyE");
    input.endFrame();
    target.fire("keydown", "Space");
    expect(input.wasPressed("interact")).toBe(false);
  });

  it("chama preventDefault nas teclas mapeadas e não nas demais (REV-002)", () => {
    const { target } = setup();
    let mapped = 0;
    let unmapped = 0;
    target.fire("keydown", "Space", { preventDefault: () => mapped++ });
    target.fire("keydown", "KeyZ", { preventDefault: () => unmapped++ });
    expect(mapped).toBe(1);
    expect(unmapped).toBe(0);
  });

  it("soltar Meta libera todas as ações presas (REV-003)", () => {
    const { target, input } = setup();
    target.fire("keydown", "KeyW");
    target.fire("keyup", "MetaLeft");
    expect(input.isActive("moveForward")).toBe(false);
  });

  it("blur solta todas as ações", () => {
    const { target, input, events } = setup();
    target.fire("keydown", "KeyW");
    target.fire("keydown", "ShiftLeft");
    target.fire("blur");
    expect(input.isActive("moveForward")).toBe(false);
    expect(input.isActive("run")).toBe(false);
    expect(events.filter(([, active]) => !active)).toHaveLength(2);
  });

  it("detach remove os ouvintes e solta as ações", () => {
    const { target, input } = setup();
    target.fire("keydown", "KeyW");
    input.detach();
    expect(target.count("keydown")).toBe(0);
    expect(target.count("keyup")).toBe(0);
    expect(target.count("blur")).toBe(0);
    expect(input.isActive("moveForward")).toBe(false);
  });

  it("calcula eixos de movimento normalizados na diagonal", () => {
    const { target, input } = setup();
    target.fire("keydown", "KeyW");
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 1 });
    target.fire("keydown", "KeyD");
    const axes = input.getMoveAxes();
    expect(Math.hypot(axes.x, axes.z)).toBeCloseTo(1);
  });
});

describe("computeMoveAxes", () => {
  it("anula direções opostas", () => {
    const state = {
      moveForward: true,
      moveBackward: true,
      moveLeft: false,
      moveRight: false,
      run: false,
      crouch: false,
      interact: false,
      lantern: false,
    };
    expect(computeMoveAxes(state)).toEqual({ x: 0, z: 0 });
  });
});

describe("fontes virtuais", () => {
  it("ação virtual dispara wasPressed e onChange como a tecla", () => {
    const { input, events } = setup();
    input.setVirtualAction("interact", true);
    expect(input.wasPressed("interact")).toBe(true);
    expect(input.isActive("interact")).toBe(true);
    input.setVirtualAction("interact", true);
    input.setVirtualAction("interact", false);
    expect(input.isActive("interact")).toBe(false);
    expect(events).toEqual([
      ["interact", true],
      ["interact", false],
    ]);
  });

  it("tecla e ação virtual na mesma ação só desativam quando ambas soltam", () => {
    const { target, input, events } = setup();
    target.fire("keydown", "KeyE");
    input.setVirtualAction("interact", true);
    input.setVirtualAction("interact", false);
    expect(input.isActive("interact")).toBe(true);
    target.fire("keyup", "KeyE");
    expect(events).toEqual([
      ["interact", true],
      ["interact", false],
    ]);
  });

  it("analógico fora da zona morta define os eixos e é limitado a 1", () => {
    const { input } = setup();
    input.setAnalogMove(0.5, 0);
    expect(input.getMoveAxes()).toEqual({ x: 0.5, z: 0 });
    input.setAnalogMove(3, 4);
    const axes = input.getMoveAxes();
    expect(Math.hypot(axes.x, axes.z)).toBeCloseTo(1);
    input.setAnalogMove(0, 0);
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 0 });
  });

  it("teclado e toque simultâneos não se anulam", () => {
    const { target, input } = setup();
    target.fire("keydown", "KeyA");
    input.setAnalogMove(0.4, 0);
    expect(input.getMoveAxes()).toEqual({ x: -1, z: 0 });
    input.setAnalogMove(0, 1);
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 1 });
  });

  it("entrada analógica inválida é ignorada", () => {
    const { input } = setup();
    input.setAnalogMove(Number.NaN, 1);
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 0 });
  });

  it("blur zera teclas, ações virtuais e analógico", () => {
    const { target, input, events } = setup();
    target.fire("keydown", "KeyW");
    input.setVirtualAction("run", true);
    input.setAnalogMove(1, 0);
    target.fire("blur");
    expect(input.isActive("run")).toBe(false);
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 0 });
    expect(events.filter(([, on]) => !on).map(([a]) => a).sort()).toEqual(["moveForward", "run"]);
  });
});

describe("TEST-055 lampião", () => {
  it("F apaga e acende", () => {
    expect(actionForKey("KeyF")).toBe("lantern");
  });
});
