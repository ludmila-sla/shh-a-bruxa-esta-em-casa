import { describe, expect, it } from "vitest";
import { WitchAI } from "./WitchAI";

const square = [
  { x: 0, z: 0 },
  { x: 10, z: 0 },
  { x: 10, z: 10 },
];

describe("WitchAI", () => {
  it("rejeita patrulha com menos de 2 waypoints", () => {
    expect(() => new WitchAI([{ x: 0, z: 0 }])).toThrow();
  });

  it("caminha em direção ao waypoint alvo com vetor unitário", () => {
    const ai = new WitchAI(square, { reachDistance: 0.5, waitSeconds: 0 });
    ai.update({ x: 0, z: 0 }, 0.1);
    const direction = ai.update({ x: 5, z: 0 }, 0.1);
    expect(ai.targetIndex).toBe(1);
    expect(direction).toEqual({ x: 1, z: 0 });
  });

  it("avança em ciclo e volta ao primeiro waypoint", () => {
    const ai = new WitchAI(square, { reachDistance: 0.5, waitSeconds: 0 });
    const visited: number[] = [];
    for (const point of [square[0]!, square[1]!, square[2]!]) {
      ai.update(point, 0.1);
      visited.push(ai.targetIndex);
    }
    expect(visited).toEqual([1, 2, 0]);
  });

  it("espera no waypoint pelo tempo configurado", () => {
    const ai = new WitchAI(square, { reachDistance: 0.5, waitSeconds: 2 });
    ai.update({ x: 0, z: 0 }, 0.1);
    expect(ai.isWaiting).toBe(true);
    expect(ai.update({ x: 0, z: 0 }, 1)).toEqual({ x: 0, z: 0 });
    expect(ai.isWaiting).toBe(true);
    ai.update({ x: 0, z: 0 }, 1.1);
    expect(ai.update({ x: 0, z: 0 }, 0.1).x).toBe(1);
  });
});
