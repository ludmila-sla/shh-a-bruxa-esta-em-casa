import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Config } from "../../core/Config";
import { PLAYER_HEIGHT, PLAYER_RADIUS } from "../../player/Player";
import { buildGrid } from "./Grid";
import { CELL, EXIT_POINT, EXIT_RADIUS, FLOOR_HEIGHT, HIDING_SPOTS, KEY_SPOTS, MAIN_DOOR_ID, OPENINGS, PLAYER_SPAWNS, PROPS, STAIRS, WITCH_ROUTINE } from "./Layout";
import { MANSION, furnitureCollider } from "./MansionData";
import { hidePeek } from "./HidePeek";
import { WALL_COLLIDER_HEIGHT, WALL_THICKNESS } from "./MansionBuilder";
import { visibleFloors } from "./Visibility";

const STEP = 0.2;
const DOOR_GAP = 1.16;
const ARCH_GAP = 1.5;
const EDGE = 0.1;
const LIMIT = 36;
const MIN_KEY_DISTANCE = 20;
const grid = buildGrid();

interface Box {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  bottom: number;
  top: number;
}

const boxes: Box[] = [];
const addBox = (floor: number, x0: number, z0: number, x1: number, z1: number, height: number): void => {
  const bottom = floor * FLOOR_HEIGHT;
  boxes.push({ x0, z0, x1, z1, bottom, top: bottom + height });
};

for (const { floor, colisores } of Object.values(MANSION.andares)) {
  for (const [x0, z0, x1, z1, top] of colisores) addBox(floor, x0, z0, x1, z1, furnitureCollider(top).height);
}
for (const h of HIDING_SPOTS) {
  if (h.size) addBox(h.floor, h.x - h.size[0] / 2, h.z - h.size[2] / 2, h.x + h.size[0] / 2, h.z + h.size[2] / 2, h.size[1]);
}
for (const p of PROPS) if (p.stand) addBox(p.floor, p.x - 0.22, p.z - 0.16, p.x + 0.22, p.z + 0.16, p.y);
for (const w of grid.walls) {
  const gap = w.opening ? (w.opening.kind === "arch" ? ARCH_GAP : DOOR_GAP) : 0;
  const spans = gap ? [[0, (CELL - gap) / 2], [CELL - (CELL - gap) / 2, CELL]] : [[0, CELL]];
  const half = WALL_THICKNESS / 2;
  for (const [s0, s1] of spans as [number, number][]) {
    if (w.orient === "x") addBox(w.floor, w.c * CELL - half, w.r * CELL + s0, w.c * CELL + half, w.r * CELL + s1, WALL_COLLIDER_HEIGHT);
    else addBox(w.floor, w.c * CELL + s0, w.r * CELL - half, w.c * CELL + s1, w.r * CELL + half, WALL_COLLIDER_HEIGHT);
  }
}

const free = (x: number, z: number, feet: number): boolean =>
  !boxes.some(
    (b) =>
      feet + EDGE < b.top &&
      feet + PLAYER_HEIGHT - EDGE > b.bottom &&
      Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)) < PLAYER_RADIUS,
  );

interface Node {
  i: number;
  j: number;
  y: number;
}

const reachable = (): Node[] => {
  const [c, r] = PLAYER_SPAWNS[0]!;
  const size = Math.round(LIMIT / STEP);
  const start: Node = { i: Math.round(((c + 0.5) * CELL) / STEP), j: Math.round(((r + 0.5) * CELL) / STEP), y: 0 };
  const seen = new Set<string>([`${start.i},${start.j},0`]);
  const queue: Node[] = [start];
  for (let head = 0; head < queue.length; head++) {
    const node = queue[head]!;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const i = node.i + di;
      const j = node.j + dj;
      if (i < 0 || j < 0 || i > size || j > size) continue;
      const y = grid.groundHeightAt(i * STEP, j * STEP, node.y);
      if (y === null) continue;
      const id = `${i},${j},${Math.round(y)}`;
      if (seen.has(id) || !free(i * STEP, j * STEP, y)) continue;
      seen.add(id);
      queue.push({ i, j, y });
    }
  }
  return queue;
};

const nodes = reachable();
const near = (floor: number, x: number, z: number, radius: number): boolean =>
  nodes.some((n) => Math.abs(n.y - floor * FLOOR_HEIGHT) < 0.5 && Math.hypot(n.i * STEP - x, n.j * STEP - z) <= radius);

const isStair = (floor: number, c: number, r: number): boolean =>
  STAIRS.some((s) => s.fromFloor === floor && s.cells.some(([sc, sr]) => sc === c && sr === r));

describe("TEST-041 mansão mobiliada: tudo continua alcançável", () => {
  it("o jogador nasce em pontos livres", () => {
    for (const [c, r] of PLAYER_SPAWNS) expect(free((c + 0.5) * CELL, (r + 0.5) * CELL, 0), `${c},${r}`).toBe(true);
  });

  it("alcança o ponto de saída, para dar para vencer", () => {
    expect(near(0, EXIT_POINT.x, EXIT_POINT.z, EXIT_RADIUS)).toBe(true);
  });

  it("alcança a chave e a porta principal", () => {
    const unreachable = KEY_SPOTS.filter((s) => !free(s.x, s.z, s.floor * FLOOR_HEIGHT) || !near(s.floor, s.x, s.z, STEP));
    expect(unreachable).toEqual([]);
    const door = OPENINGS.find((o) => o.id === MAIN_DOOR_ID)!;
    expect(near(door.floor, (door.a[0] + 0.5) * CELL, door.b[1] * CELL, Config.player.interactDistance)).toBe(true);
  });

  it("TEST-047: a chave nunca fica perto da saída nem de onde o jogador começa", () => {
    const origins = [
      ...PLAYER_SPAWNS.map(([c, r]) => ({ floor: 1, c, r })),
      grid.cellAt(EXIT_POINT.x, EXIT_POINT.z - EDGE, 0)!,
    ];
    const close = KEY_SPOTS.filter((s) => {
      const goal = grid.cellAt(s.x, s.z, s.floor * FLOOR_HEIGHT)!;
      return origins.some((o) => grid.path(o, goal)!.distance < MIN_KEY_DISTANCE);
    });
    expect(close).toEqual([]);
    expect(new Set(KEY_SPOTS.map((s) => s.floor)).size).toBe(4);
  });

  it("usa todos os esconderijos e sai deles em ponto livre", () => {
    const failed = HIDING_SPOTS.filter(
      (h) =>
        !near(h.floor, h.x, h.z, Config.player.interactDistance) ||
        !free(h.exit[0], h.exit[1], h.floor * FLOOR_HEIGHT) ||
        !near(h.floor, h.exit[0], h.exit[1], STEP),
    ).map((h) => h.id);
    expect(failed).toEqual([]);
  });

  it("TEST-046: a visão do esconderijo fica fora do móvel e a bruxa tem onde parar na frente", () => {
    const failed = HIDING_SPOTS.filter((h) => {
      const { camera, stand } = hidePeek(h);
      const insideFurniture = boxes.some((b) => camera.x > b.x0 && camera.x < b.x1 && camera.z > b.z0 && camera.z < b.z1 && camera.y > b.bottom && camera.y < b.top);
      return insideFurniture || !free(stand.x, stand.z, h.floor * FLOOR_HEIGHT) || !near(h.floor, stand.x, stand.z, STEP);
    }).map((h) => h.id);
    expect(failed).toEqual([]);
  });

  it("interage com todos os itens", () => {
    expect(PROPS.filter((p) => !near(p.floor, p.x, p.z, Config.player.interactDistance)).map((p) => p.id)).toEqual([]);
  });

  it("entra em todos os cômodos e nas paradas da bruxa", () => {
    const closed = grid
      .walkableCells()
      .filter((cell) => !isStair(cell.floor, cell.c, cell.r))
      .filter((cell) => !near(cell.floor, (cell.c + 0.5) * CELL, (cell.r + 0.5) * CELL, CELL / 2))
      .map((cell) => `${cell.floor}:${cell.c},${cell.r}`);
    expect(closed).toEqual([]);
    for (const s of WITCH_ROUTINE) expect(near(s.floor, (s.c + 0.5) * CELL, (s.r + 0.5) * CELL, CELL / 2), `${s.floor}:${s.c},${s.r}`).toBe(true);
  });
});

describe("TEST-042 andares desenhados", () => {
  it("desenha só o andar atual longe das escadas", () => {
    expect(visibleFloors({ x: 33, y: 0, z: 6 })).toEqual([0]);
  });

  it("na escada desenha os dois andares ligados", () => {
    expect(visibleFloors({ x: 16.5, y: FLOOR_HEIGHT / 2, z: 18 })).toEqual([0, 1]);
  });

  it("perto da escada inclui o andar ao qual ela leva", () => {
    expect(visibleFloors({ x: 1.5, y: 0, z: 10.5 })).toContain(-1);
    expect(visibleFloors({ x: 16.5, y: FLOOR_HEIGHT, z: 13.5 })).toContain(0);
  });
});

describe("TEST-040 peso dos cômodos", () => {
  it("os arquivos da mansão somam no máximo 4 MB", () => {
    const folder = fileURLToPath(new URL("../../../public/assets/mansao", import.meta.url));
    const total = (dir: string): number =>
      readdirSync(dir, { withFileTypes: true }).reduce((sum, e) => sum + (e.isDirectory() ? total(join(dir, e.name)) : statSync(join(dir, e.name)).size), 0);
    expect(total(folder)).toBeLessThanOrEqual(4 * 1024 * 1024);
  });
});
