import { describe, expect, it } from "vitest";
import { buildGrid, type Cell } from "../world/mansion/Grid";
import { FLOOR_HEIGHT, WITCH_ROUTINE } from "../world/mansion/Layout";
import { Navigator } from "./Navigator";

describe("Navigator", () => {
  const grid = buildGrid();

  function walk(from: Cell, to: Cell, seconds: number) {
    const nav = new Navigator(grid);
    const start = grid.cellPoint(from);
    let pose = { x: start.x, z: start.z, feetY: start.y };
    let arrived = false;
    for (let t = 0; t < seconds * 20 && !arrived; t++) {
      const s = nav.step(pose, to, null, 3, 0.05);
      pose = { x: s.x, z: s.z, feetY: s.feetY };
      arrived = s.arrived;
    }
    return { pose, arrived };
  }

  it("chega ao proximo ponto da rotina no mesmo andar", () => {
    const a = WITCH_ROUTINE[0]!;
    const b = WITCH_ROUTINE[1]!;
    const result = walk({ floor: a.floor, c: a.c, r: a.r }, { floor: b.floor, c: b.c, r: b.r }, 40);
    expect(result.arrived).toBe(true);
  });

  it("sobe escadas ate o outro andar", () => {
    const result = walk({ floor: 0, c: 1, r: 1 }, { floor: 1, c: 3, r: 1 }, 90);
    expect(result.arrived).toBe(true);
    expect(result.pose.feetY).toBeCloseTo(FLOOR_HEIGHT, 1);
  });

  it("percorre toda a rotina sem travar", () => {
    for (let i = 0; i < WITCH_ROUTINE.length; i++) {
      const a = WITCH_ROUTINE[i]!;
      const b = WITCH_ROUTINE[(i + 1) % WITCH_ROUTINE.length]!;
      const result = walk({ floor: a.floor, c: a.c, r: a.r }, { floor: b.floor, c: b.c, r: b.r }, 120);
      expect(result.arrived, `${i}`).toBe(true);
    }
  });

  it("sem meta nao se move", () => {
    const nav = new Navigator(grid);
    const p = grid.cellPoint({ floor: 0, c: 1, r: 1 });
    const s = nav.step({ x: p.x, z: p.z, feetY: p.y }, null, null, 3, 0.05);
    expect(s.moving).toBe(false);
  });
});
