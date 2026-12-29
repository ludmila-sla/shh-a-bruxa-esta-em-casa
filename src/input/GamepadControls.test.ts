import { describe, expect, it } from "vitest";
import { GamepadControls, type PadState } from "./GamepadControls";
import { InputManager } from "./InputManager";

const pad = (pressed: readonly number[] = [], axes: readonly number[] = [0, 0, 0, 0]): PadState => ({
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })),
  axes,
});

const setup = () => {
  const input = new InputManager();
  let state: PadState | null = pad();
  const controls = new GamepadControls(input, () => [state]);
  return {
    input,
    controls,
    set: (next: PadState | null) => {
      state = next;
    },
  };
};

describe("TEST-048 controle de videogame", () => {
  it("anda com o analógico e o direcional, corre, agacha e interage", () => {
    const { input, controls, set } = setup();
    set(pad([], [0, -1, 0, 0]));
    controls.poll(true);
    expect(input.getMoveAxes().z).toBeCloseTo(1);
    set(pad([15, 7, 1, 0]));
    controls.poll(true);
    expect(input.getMoveAxes().x).toBeCloseTo(1);
    expect(input.getState()).toMatchObject({ run: true, crouch: true, interact: true });
    expect(input.wasPressed("interact")).toBe(true);
  });

  it("TEST-055: Y aciona o lampião", () => {
    const { input, controls, set } = setup();
    set(pad([3]));
    controls.poll(true);
    expect(input.wasPressed("lantern")).toBe(true);
  });

  it("ignora a folga do analógico e devolve a câmera do direito", () => {
    const { input, controls, set } = setup();
    set(pad([], [0.1, -0.1, 0.1, 0]));
    const still = controls.poll(true);
    expect(still.used).toBe(false);
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 0 });
    set(pad([], [0, 0, 1, -1]));
    expect(controls.poll(true).look).toEqual({ x: 1, y: -1 });
  });

  it("navega no menu um passo por toque e não repete o botão ao começar a partida", () => {
    const { input, controls, set } = setup();
    set(pad([13]));
    expect(controls.poll(false).step).toBe(1);
    expect(controls.poll(false).step).toBe(0);
    set(pad([0]));
    expect(controls.poll(false).accept).toBe(true);
    controls.poll(true);
    expect(input.isActive("interact")).toBe(false);
    set(pad());
    controls.poll(true);
    set(pad([0]));
    controls.poll(true);
    expect(input.wasPressed("interact")).toBe(true);
  });

  it("solta tudo ao desconectar sem soltar o que o toque segura", () => {
    const { input, controls, set } = setup();
    input.setVirtualAction("crouch", true);
    set(pad([2], [1, 0, 0, 0]));
    controls.poll(true);
    set(null);
    controls.poll(true);
    expect(input.isActive("run")).toBe(false);
    expect(input.getMoveAxes()).toEqual({ x: 0, z: 0 });
    expect(input.isActive("crouch")).toBe(true);
  });
});
