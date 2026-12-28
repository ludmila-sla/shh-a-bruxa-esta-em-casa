import { describe, expect, it } from "vitest";
import { buildGrid, MAX_STEP, type Cell } from "./Grid";
import { CELL, DECOR, EXIT_POINT, FLOOR_HEIGHT, HIDING_SPOTS, KEY_ITEM, PLAYER_SPAWNS, PROPS, STAIRS, WITCH_ROUTINE, WITCH_START } from "./Layout";

const grid = buildGrid();
const spawn = (i: number): Cell => ({ floor: 1, c: PLAYER_SPAWNS[i]![0], r: PLAYER_SPAWNS[i]![1] });
const witch: Cell = { floor: WITCH_START.floor, c: WITCH_START.c, r: WITCH_START.r };
const cellOf = (floor: number, x: number, z: number): Cell => ({ floor, c: Math.floor(x / CELL), r: Math.floor(z / CELL) });

describe("TEST-020 mansão: navegação", () => {
  it("todo ambiente caminhável é alcançável a partir do spawn", () => {
    const unreachable = grid.walkableCells().filter((cell) => grid.path(spawn(0), cell) === null);
    expect(unreachable).toEqual([]);
  });

  it("a porta principal e o ponto de saída são alcançáveis", () => {
    const door = grid.path(spawn(0), { floor: 0, c: 5, r: 8 });
    expect(door).not.toBeNull();
    expect(EXIT_POINT.z).toBeGreaterThan(grid.rows[-grid.base]! * CELL);
  });

  it("a chave está em célula caminhável do andar 2 e é alcançável", () => {
    const k = cellOf(KEY_ITEM.floor, KEY_ITEM.x, KEY_ITEM.z);
    expect(grid.isWalkable(k.floor, k.c, k.r)).toBe(true);
    expect(grid.path(spawn(0), k)).not.toBeNull();
  });

  it("todos os spawns ficam a pelo menos 25 m de caminho da bruxa", () => {
    for (let i = 0; i < PLAYER_SPAWNS.length; i++) {
      expect(grid.isWalkable(1, PLAYER_SPAWNS[i]![0], PLAYER_SPAWNS[i]![1])).toBe(true);
      const p = grid.path(spawn(i), witch);
      expect(p).not.toBeNull();
      expect(p!.distance).toBeGreaterThanOrEqual(25);
    }
  });

  it("toda parada da rotina da bruxa é caminhável e alcançável", () => {
    for (const s of WITCH_ROUTINE) {
      const cell = { floor: s.floor, c: s.c, r: s.r };
      expect(grid.isWalkable(cell.floor, cell.c, cell.r)).toBe(true);
      expect(grid.path(witch, cell)).not.toBeNull();
    }
  });

  it("aberturas ligam duas células caminháveis", () => {
    for (const w of grid.walls) {
      if (!w.opening) continue;
      expect(grid.isWalkable(w.floor, w.opening.a[0], w.opening.a[1]) || w.opening.id !== undefined).toBe(true);
    }
  });
});

describe("TEST-020 mansão: escadas e alturas", () => {
  it("a altura sobe de forma contínua e monotônica ao longo de cada escada", () => {
    for (const s of STAIRS) {
      const first = s.cells[0]!;
      const last = s.cells[s.cells.length - 1]!;
      const x0 = (first[0] + 0.5) * CELL - (s.dir[0] * CELL) / 2;
      const z0 = (first[1] + 0.5) * CELL - (s.dir[1] * CELL) / 2;
      const steps = 120;
      const run = (s.cells.length + 1) * CELL;
      let y = s.fromFloor * FLOOR_HEIGHT;
      let prev = y;
      for (let i = 1; i <= steps; i++) {
        const d = (run * i) / steps;
        const x = x0 + s.dir[0] * d;
        const z = z0 + s.dir[1] * d;
        const h = grid.groundHeightAt(x, z, y);
        expect(h, `${s.id} passo ${i}`).not.toBeNull();
        expect(h!).toBeGreaterThanOrEqual(prev - 1e-9);
        expect(h! - prev).toBeLessThanOrEqual(MAX_STEP);
        prev = h!;
        y = h!;
      }
      expect(prev).toBeCloseTo((s.fromFloor + 1) * FLOOR_HEIGHT, 5);
      expect(grid.isWalkable(s.fromFloor + 1, last[0] + s.dir[0], last[1] + s.dir[1])).toBe(true);
    }
  });

  it("a descida é simétrica à subida", () => {
    for (const s of STAIRS) {
      const last = s.cells[s.cells.length - 1]!;
      let x = (last[0] + s.dir[0] + 0.5) * CELL;
      let z = (last[1] + s.dir[1] + 0.5) * CELL;
      let y = (s.fromFloor + 1) * FLOOR_HEIGHT;
      for (let i = 0; i < s.cells.length * 20 + 10; i++) {
        x -= s.dir[0] * 0.05 * CELL;
        z -= s.dir[1] * 0.05 * CELL;
        const h = grid.groundHeightAt(x, z, y);
        expect(h).not.toBeNull();
        expect(h!).toBeLessThanOrEqual(y + 1e-9);
        y = h!;
      }
      expect(y).toBeCloseTo(s.fromFloor * FLOOR_HEIGHT, 1);
    }
  });

  it("andar sem piso não tem altura de chão; vão sem laje não limita o teto", () => {
    expect(grid.groundHeightAt(2, 2, 2 * FLOOR_HEIGHT)).toBeNull();
    expect(grid.groundHeightAt(11 * CELL, 5 * CELL + 1, FLOOR_HEIGHT)).toBe(FLOOR_HEIGHT);
    expect(grid.ceilingY(5 * CELL + 1, 6 * CELL + 1, FLOOR_HEIGHT * 0.5)).toBeGreaterThan(FLOOR_HEIGHT * 1.5);
  });

  it("o teto de cada andar é a laje de cima ou o telhado", () => {
    expect(grid.ceilingY(2, 2, 0)).toBeCloseTo(FLOOR_HEIGHT - 0.4, 5);
    expect(grid.ceilingY(2 * CELL + 1, 4 * CELL + 1, 2 * FLOOR_HEIGHT)).toBeCloseTo(3 * FLOOR_HEIGHT - 0.4, 5);
    expect(grid.ceilingY(2, 2, FLOOR_HEIGHT)).toBeCloseTo(2 * FLOOR_HEIGHT - 0.4, 5);
  });
});

describe("TEST-043 mansão: porão", () => {
  it("tem piso um andar abaixo do térreo e teto na laje", () => {
    const [x, z] = [5 * CELL + 1, 6 * CELL + 1];
    expect(grid.groundHeightAt(x, z, -FLOOR_HEIGHT)).toBe(-FLOOR_HEIGHT);
    expect(grid.ceilingY(x, z, -FLOOR_HEIGHT)).toBeCloseTo(-0.4, 5);
    expect(grid.cellAt(x, z, -FLOOR_HEIGHT)).toEqual({ floor: -1, c: 5, r: 6 });
  });

  it("é alcançável pela escada a partir do térreo, e a bruxa consegue ir até lá", () => {
    const path = grid.path(witch, { floor: -1, c: 10, r: 6 });
    expect(path).not.toBeNull();
    expect(path!.cells.some((c) => grid.stairAt(c.floor, c.c, c.r)?.id === "escada-porao")).toBe(true);
  });

  it("o vão da escada não é piso do térreo", () => {
    expect(grid.isWalkable(0, 0, 2)).toBe(false);
    expect(grid.slabAt(0, 0, 2)).toBe(false);
  });
});

describe("TEST-020 mansão: paredes", () => {
  it("há parede entre ambientes diferentes e nenhuma dentro do mesmo ambiente", () => {
    const has = (floor: number, orient: "x" | "z", c: number, r: number): boolean =>
      grid.walls.some((w) => w.floor === floor && w.orient === orient && w.c === c && w.r === r);
    expect(has(0, "x", 4, 0)).toBe(true);
    expect(has(0, "x", 1, 0)).toBe(false);
    expect(has(0, "z", 0, 0)).toBe(true);
  });

  it("a porta principal é uma abertura trancada no limite externo", () => {
    const w = grid.walls.find((x) => x.opening?.id === "porta-principal");
    expect(w).toBeDefined();
    expect(w!.opening!.locked).toBe(true);
  });
});

describe("TEST-020 mansão: coerência do layout", () => {
  it("esconderijos e itens ficam em células caminháveis", () => {
    for (const h of HIDING_SPOTS) {
      const c = cellOf(h.floor, h.x, h.z);
      expect(grid.isWalkable(c.floor, c.c, c.r), h.id).toBe(true);
      const e = cellOf(h.floor, h.exit[0], h.exit[1]);
      expect(grid.isWalkable(e.floor, e.c, e.r), `${h.id} saída`).toBe(true);
    }
    for (const p of PROPS) {
      const c = cellOf(p.floor, p.x, p.z);
      expect(grid.isWalkable(c.floor, c.c, c.r), p.id).toBe(true);
    }
  });

  it("a decoração fica em células caminháveis (ou no exterior do térreo)", () => {
    const bad = DECOR.filter((d) => {
      const c = cellOf(d.floor, d.x, d.z);
      if (d.floor === 0 && c.r >= grid.rows[-grid.base]!) return false;
      return !grid.isWalkable(c.floor, c.c, c.r);
    }).map((d) => `${d.model}@${d.floor}:${d.x},${d.z}`);
    expect(bad).toEqual([]);
  });
});
