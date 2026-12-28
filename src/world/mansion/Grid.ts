import { BASE_FLOOR, CELL, COLS, FLOORS, FLOOR_HEIGHT, OPENINGS, STAIRS, type Opening, type Stair } from "./Layout";

export const SLAB_THICKNESS = 0.4;
export const MAX_STEP = 0.8;
export const EMPTY = ".";
export const VOID = "v";

export interface Cell {
  readonly floor: number;
  readonly c: number;
  readonly r: number;
}

export interface WallEdge {
  readonly floor: number;
  readonly orient: "x" | "z";
  readonly c: number;
  readonly r: number;
  readonly opening?: Opening;
}

export interface NavPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface MansionGrid {
  readonly floors: number;
  /** Número do andar mais baixo; `rows[i]` é o andar `base + i`. */
  readonly base: number;
  readonly rows: readonly number[];
  readonly walls: readonly WallEdge[];
  charAt(floor: number, c: number, r: number): string;
  isWalkable(floor: number, c: number, r: number): boolean;
  openingBetween(floor: number, a: readonly [number, number], b: readonly [number, number]): Opening | undefined;
  groundHeightAt(x: number, z: number, y: number): number | null;
  ceilingY(x: number, z: number, y: number): number;
  neighbors(cell: Cell): readonly Cell[];
  walkableCells(): readonly Cell[];
  path(from: Cell, to: Cell): { cells: readonly Cell[]; distance: number } | null;
  cellPoint(cell: Cell): NavPoint;
  stairAt(floor: number, c: number, r: number): Stair | undefined;
  slabAt(level: number, c: number, r: number): boolean;
  cellAt(x: number, z: number, y: number): Cell | null;
}

const key = (f: number, c: number, r: number): string => `${f}:${c}:${r}`;
const normEdge = (f: number, a: readonly [number, number], b: readonly [number, number]): string => {
  const first = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? a : b;
  const second = first === a ? b : a;
  return `${f}|${first[0]},${first[1]}|${second[0]},${second[1]}`;
};

export const stairHeight = (stair: Stair, t: number): number => (FLOOR_HEIGHT * t) / stair.cells.length + stair.fromFloor * FLOOR_HEIGHT;

export const buildGrid = (
  floorsData: readonly (readonly string[])[] = FLOORS,
  openings: readonly Opening[] = OPENINGS,
  stairs: readonly Stair[] = STAIRS,
  base: number = BASE_FLOOR,
): MansionGrid => {
  const floors = floorsData.length;
  const top = base + floors;
  const rows = floorsData.map((f) => f.length);

  const charAt = (f: number, c: number, r: number): string => {
    if (f < base || f >= top || c < 0 || c >= COLS || r < 0 || r >= rows[f - base]!) return EMPTY;
    return floorsData[f - base]![r]![c] ?? EMPTY;
  };
  const isWalkable = (f: number, c: number, r: number): boolean => {
    const ch = charAt(f, c, r);
    return ch !== EMPTY && ch !== VOID;
  };

  const openingMap = new Map<string, Opening>();
  for (const o of openings) openingMap.set(normEdge(o.floor, o.a, o.b), o);
  const openingBetween = (f: number, a: readonly [number, number], b: readonly [number, number]): Opening | undefined =>
    openingMap.get(normEdge(f, a, b));

  const walls: WallEdge[] = [];
  for (let f = base; f < top; f++) {
    for (let r = 0; r < rows[f - base]!; r++) {
      for (let c = -1; c < COLS; c++) {
        const a = charAt(f, c, r);
        const b = charAt(f, c + 1, r);
        if (a !== b) {
          const opening = openingBetween(f, [c, r], [c + 1, r]);
          walls.push({ floor: f, orient: "x", c: c + 1, r, ...(opening ? { opening } : {}) });
        }
      }
    }
    for (let r = -1; r < rows[f - base]!; r++) {
      for (let c = 0; c < COLS; c++) {
        const a = charAt(f, c, r);
        const b = charAt(f, c, r + 1);
        if (a !== b) {
          const opening = openingBetween(f, [c, r], [c, r + 1]);
          walls.push({ floor: f, orient: "z", c, r: r + 1, ...(opening ? { opening } : {}) });
        }
      }
    }
  }

  const stairCell = new Map<string, { stair: Stair; index: number }>();
  for (const s of stairs) s.cells.forEach((cell, index) => stairCell.set(key(s.fromFloor, cell[0], cell[1]), { stair: s, index }));
  const stairAt = (f: number, c: number, r: number): Stair | undefined => stairCell.get(key(f, c, r))?.stair;

  const slabAt = (g: number, c: number, r: number): boolean => {
    if (g >= top) return charAt(top - 1, c, r) !== EMPTY;
    const ch = charAt(g, c, r);
    if (ch === VOID) return false;
    if (ch !== EMPTY) return true;
    return g > base && charAt(g - 1, c, r) !== EMPTY;
  };

  const groundHeightAt = (x: number, z: number, y: number): number | null => {
    const c = Math.floor(x / CELL);
    const r = Math.floor(z / CELL);
    let best: number | null = null;
    const consider = (h: number): void => {
      if (Math.abs(h - y) > MAX_STEP) return;
      if (best === null || Math.abs(h - y) < Math.abs(best - y)) best = h;
    };
    for (let f = base; f < top; f++) {
      const info = stairCell.get(key(f, c, r));
      if (info) {
        const { stair, index } = info;
        const cell = stair.cells[index]!;
        const local = stair.dir[0] !== 0 ? (x - cell[0] * CELL) / CELL : (z - cell[1] * CELL) / CELL;
        const t = index + (stair.dir[0] + stair.dir[1] > 0 ? local : 1 - local);
        consider(stairHeight(stair, Math.min(Math.max(t, 0), stair.cells.length)));
      } else if (isWalkable(f, c, r)) {
        consider(f * FLOOR_HEIGHT);
      }
    }
    return best;
  };

  const cellAt = (x: number, z: number, y: number): Cell | null => {
    const c = Math.floor(x / CELL);
    const r = Math.floor(z / CELL);
    let best: Cell | null = null;
    let bestDiff = Number.POSITIVE_INFINITY;
    for (let f = base; f < top; f++) {
      const info = stairCell.get(key(f, c, r));
      if (!info && !isWalkable(f, c, r)) continue;
      let h = f * FLOOR_HEIGHT;
      if (info) {
        const { stair, index } = info;
        const cell = stair.cells[index]!;
        const local = stair.dir[0] !== 0 ? (x - cell[0] * CELL) / CELL : (z - cell[1] * CELL) / CELL;
        h = stairHeight(stair, Math.min(Math.max(index + (stair.dir[0] + stair.dir[1] > 0 ? local : 1 - local), 0), stair.cells.length));
      }
      const diff = Math.abs(h - y);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = { floor: f, c, r };
      }
    }
    return best;
  };

  const ceilingY = (x: number, z: number, y: number): number => {
    const c = Math.floor(x / CELL);
    const r = Math.floor(z / CELL);
    const f = Math.max(base, Math.floor((y + 0.5) / FLOOR_HEIGHT));
    for (let g = f + 1; g <= top; g++) {
      if (slabAt(g, c, r)) return g * FLOOR_HEIGHT - SLAB_THICKNESS;
    }
    return Number.POSITIVE_INFINITY;
  };

  const links = new Map<string, Cell[]>();
  const link = (a: Cell, b: Cell): void => {
    const ka = key(a.floor, a.c, a.r);
    const list = links.get(ka);
    if (list) list.push(b);
    else links.set(ka, [b]);
  };
  const dirs: readonly (readonly [number, number])[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const all: Cell[] = [];
  for (let f = base; f < top; f++) {
    for (let r = 0; r < rows[f - base]!; r++) {
      for (let c = 0; c < COLS; c++) {
        if (!isWalkable(f, c, r)) continue;
        const here: Cell = { floor: f, c, r };
        all.push(here);
        for (const [dc, dr] of dirs) {
          const nc = c + dc;
          const nr = r + dr;
          if (!isWalkable(f, nc, nr)) continue;
          const same = charAt(f, c, r) === charAt(f, nc, nr);
          const open = openingBetween(f, [c, r], [nc, nr]);
          if (same || open) link(here, { floor: f, c: nc, r: nr });
        }
      }
    }
  }
  for (const s of stairs) {
    const last = s.cells[s.cells.length - 1]!;
    const top: Cell = { floor: s.fromFloor + 1, c: last[0] + s.dir[0], r: last[1] + s.dir[1] };
    const bottom: Cell = { floor: s.fromFloor, c: last[0], r: last[1] };
    if (isWalkable(top.floor, top.c, top.r)) {
      link(bottom, top);
      link(top, bottom);
    }
  }

  const neighbors = (cell: Cell): readonly Cell[] => links.get(key(cell.floor, cell.c, cell.r)) ?? [];

  const cellPoint = (cell: Cell): NavPoint => {
    const x = (cell.c + 0.5) * CELL;
    const z = (cell.r + 0.5) * CELL;
    const info = stairCell.get(key(cell.floor, cell.c, cell.r));
    if (info) return { x, y: stairHeight(info.stair, info.index + 0.5), z };
    return { x, y: cell.floor * FLOOR_HEIGHT, z };
  };

  const path = (from: Cell, to: Cell): { cells: readonly Cell[]; distance: number } | null => {
    const start = key(from.floor, from.c, from.r);
    const goal = key(to.floor, to.c, to.r);
    const dist = new Map<string, number>([[start, 0]]);
    const prev = new Map<string, Cell>();
    const open: { cell: Cell; d: number }[] = [{ cell: from, d: 0 }];
    const done = new Set<string>();
    while (open.length > 0) {
      let bi = 0;
      for (let i = 1; i < open.length; i++) if (open[i]!.d < open[bi]!.d) bi = i;
      const { cell, d } = open.splice(bi, 1)[0]!;
      const k = key(cell.floor, cell.c, cell.r);
      if (done.has(k)) continue;
      done.add(k);
      if (k === goal) break;
      const p = cellPoint(cell);
      for (const n of neighbors(cell)) {
        const nk = key(n.floor, n.c, n.r);
        if (done.has(nk)) continue;
        const q = cellPoint(n);
        const nd = d + Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
        if (nd < (dist.get(nk) ?? Number.POSITIVE_INFINITY)) {
          dist.set(nk, nd);
          prev.set(nk, cell);
          open.push({ cell: n, d: nd });
        }
      }
    }
    if (!dist.has(goal)) return null;
    const cells: Cell[] = [to];
    let cur = goal;
    while (cur !== start) {
      const p = prev.get(cur)!;
      cells.push(p);
      cur = key(p.floor, p.c, p.r);
    }
    cells.reverse();
    return { cells, distance: dist.get(goal)! };
  };

  return {
    floors,
    base,
    rows,
    walls,
    charAt,
    isWalkable,
    openingBetween,
    groundHeightAt,
    ceilingY,
    neighbors,
    walkableCells: () => all,
    path,
    cellPoint,
    stairAt,
    slabAt,
    cellAt,
  };
};
