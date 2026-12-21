import { describe, expect, it } from "vitest";
import { applyCameraDrag } from "./CameraDrag";

const config = { sensitivity: 0.01, minBeta: 0.4, maxBeta: 1.35 };

describe("applyCameraDrag", () => {
  it("arrastar para a direita diminui alpha", () => {
    expect(applyCameraDrag({ alpha: 1, beta: 1 }, 10, 0, config).alpha).toBeCloseTo(0.9);
  });

  it("arrastar para baixo diminui beta", () => {
    expect(applyCameraDrag({ alpha: 1, beta: 1 }, 0, 10, config).beta).toBeCloseTo(0.9);
  });

  it("beta respeita os limites", () => {
    expect(applyCameraDrag({ alpha: 0, beta: 1 }, 0, 10000, config).beta).toBe(0.4);
    expect(applyCameraDrag({ alpha: 0, beta: 1 }, 0, -10000, config).beta).toBe(1.35);
  });

  it("delta inválido não altera os ângulos", () => {
    const angles = { alpha: 1, beta: 1 };
    expect(applyCameraDrag(angles, Number.NaN, 5, config)).toBe(angles);
  });
});
