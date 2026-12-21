import { describe, expect, it } from "vitest";
import { joystickAxes, VirtualJoystick } from "./TouchControls";

const center = { x: 100, y: 100 };
const config = { radius: 50, deadZone: 0.2 };

describe("joystickAxes", () => {
  it("fica zerado dentro da zona morta", () => {
    expect(joystickAxes(center, { x: 105, y: 100 }, config)).toEqual({ x: 0, z: 0 });
  });

  it("deflexão total vale 1 e arrastar para cima é frente", () => {
    const axes = joystickAxes(center, { x: 100, y: 50 }, config);
    expect(axes.x).toBeCloseTo(0);
    expect(axes.z).toBeCloseTo(1);
  });

  it("além do raio continua em 1", () => {
    const axes = joystickAxes(center, { x: 400, y: 100 }, config);
    expect(axes.x).toBeCloseTo(1);
    expect(axes.z).toBeCloseTo(0);
  });

  it("diagonal tem comprimento no máximo 1", () => {
    const axes = joystickAxes(center, { x: 200, y: 200 }, config);
    expect(Math.hypot(axes.x, axes.z)).toBeCloseTo(1);
    expect(axes.x).toBeGreaterThan(0);
    expect(axes.z).toBeLessThan(0);
  });

  it("meia deflexão fora da zona morta é proporcional", () => {
    const axes = joystickAxes(center, { x: 75, y: 100 }, config);
    expect(axes.x).toBeCloseTo(-(0.5 - 0.2) / 0.8);
  });

  it("raio inválido não gera NaN", () => {
    expect(joystickAxes(center, { x: 10, y: 10 }, { radius: 0, deadZone: 0.1 })).toEqual({ x: 0, z: 0 });
  });
});

describe("VirtualJoystick", () => {
  it("begin, move e end", () => {
    const stick = new VirtualJoystick(config);
    expect(stick.active).toBe(false);
    stick.begin(center);
    expect(stick.active).toBe(true);
    expect(stick.move({ x: 150, y: 100 }).x).toBeCloseTo(1);
    stick.end();
    expect(stick.active).toBe(false);
    expect(stick.axes).toEqual({ x: 0, z: 0 });
  });

  it("move sem begin é ignorado", () => {
    const stick = new VirtualJoystick(config);
    expect(stick.move({ x: 1, y: 1 })).toEqual({ x: 0, z: 0 });
  });
});
