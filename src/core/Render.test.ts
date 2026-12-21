import { describe, expect, it } from "vitest";
import { hardwareScalingLevel, isPortrait } from "./Render";

describe("hardwareScalingLevel", () => {
  it("desktop mantém 1", () => {
    expect(hardwareScalingLevel(2, false)).toBe(1);
  });

  it("celular limita a resolução efetiva a 1,5", () => {
    expect(hardwareScalingLevel(3, true, 1.5)).toBeCloseTo(1 / 1.5);
    expect(hardwareScalingLevel(2.75, true, 1.5)).toBeCloseTo(1 / 1.5);
  });

  it("celular com DPR baixo usa o próprio DPR", () => {
    expect(hardwareScalingLevel(1, true, 1.5)).toBe(1);
  });

  it("DPR inválido cai para 1", () => {
    expect(hardwareScalingLevel(Number.NaN, true, 1.5)).toBe(1);
    expect(hardwareScalingLevel(0, true, 1.5)).toBe(1);
  });
});

describe("isPortrait", () => {
  it("compara altura e largura", () => {
    expect(isPortrait(400, 800)).toBe(true);
    expect(isPortrait(800, 400)).toBe(false);
    expect(isPortrait(500, 500)).toBe(false);
  });
});
