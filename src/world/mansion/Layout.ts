import { MANSION } from "./MansionData";

export const CELL = 3;
/** As coordenadas abaixo foram desenhadas para células de 2 m; WORLD_SCALE as leva ao tamanho real. */
export const WORLD_SCALE = CELL / 2;
export const FLOOR_HEIGHT = 3.4;
export const COLS = 12;

export type OpeningKind = "arch" | "door";

export interface Opening {
  readonly floor: number;
  readonly a: readonly [number, number];
  readonly b: readonly [number, number];
  readonly kind: OpeningKind;
  readonly id?: string;
  readonly locked?: boolean;
}

export interface Stair {
  readonly id: string;
  readonly fromFloor: number;
  readonly cells: readonly (readonly [number, number])[];
  readonly dir: readonly [number, number];
}

export interface RoomInfo {
  readonly name: string;
  readonly floorStyle: "wood" | "stone" | "rug";
  readonly tint: readonly [number, number, number];
}

/** Número do andar mais baixo (porão); o térreo é o andar 0. */
export const BASE_FLOOR = -1;

export const BASEMENT = [
  "VVVMMMLLLDDD",
  "eVVMMMLLLDDD",
  "eVVMMMLLLDDD",
  "eVVMMMLLLDDD",
  "bbbbbbbbbbbb",
  "XXXXZZZZIIII",
  "XXXXZZZZIIII",
  "XXXXZZZZIIII",
] as const;

export const GROUND = [
  "KKKKJJJJJJLL",
  "vKKKJJJJJJLL",
  "vKKKJJJJJJLL",
  "vDKKJJJJJJLL",
  "CCCCCCCCCCCC",
  "OOOHHEHHHUUU",
  "OOOHHEHHHUUU",
  "OOOHHEHHHUUU",
  "...HHHHHH...",
] as const;

export const FIRST = [
  "GGGGBBBBBBBB",
  "GGGGBBBBBBBB",
  "GGGGBBBBBBBB",
  "WWGGBBBBBBBB",
  "cccccccccccc",
  "PPPPPvRRRRRR",
  "PPPPPvRRFFFR",
  "PPPPPvRRRRRR",
] as const;

export const SECOND = [
  "............",
  "............",
  "AAAASSSSSSSS",
  "AAAASSSSSSSS",
  "nnnnnnnnnnnn",
  "QQQQQQTTTTTT",
  "QQQQQQTTvvvT",
  "QQQQQQTTTTTT",
] as const;

export const FLOORS: readonly (readonly string[])[] = [BASEMENT, GROUND, FIRST, SECOND];

/** Ambientes por andar, na mesma ordem de `FLOORS` (índice = andar - `BASE_FLOOR`). */
export const ROOMS: readonly Record<string, RoomInfo>[] = [
  {
    V: { name: "Adega", floorStyle: "stone", tint: [0.6, 0.55, 0.5] },
    M: { name: "Caldeira", floorStyle: "stone", tint: [0.65, 0.55, 0.5] },
    L: { name: "Lavanderia", floorStyle: "stone", tint: [0.6, 0.65, 0.65] },
    D: { name: "Depósito", floorStyle: "stone", tint: [0.55, 0.55, 0.5] },
    b: { name: "Corredor do porão", floorStyle: "stone", tint: [0.55, 0.55, 0.6] },
    X: { name: "Celas", floorStyle: "stone", tint: [0.5, 0.55, 0.55] },
    Z: { name: "Cripta", floorStyle: "stone", tint: [0.55, 0.6, 0.5] },
    I: { name: "Sala de ritual", floorStyle: "stone", tint: [0.65, 0.5, 0.55] },
    e: { name: "Escada do porão", floorStyle: "stone", tint: [0.55, 0.55, 0.55] },
  },
  {
    K: { name: "Cozinha", floorStyle: "stone", tint: [0.95, 0.9, 0.8] },
    J: { name: "Sala de jantar", floorStyle: "wood", tint: [0.9, 0.7, 0.75] },
    L: { name: "Sala de estar", floorStyle: "rug", tint: [0.8, 0.7, 0.95] },
    D: { name: "Despensa", floorStyle: "stone", tint: [0.7, 0.75, 0.7] },
    C: { name: "Corredor térreo", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
    O: { name: "Escritório", floorStyle: "wood", tint: [0.7, 0.8, 0.8] },
    H: { name: "Hall principal", floorStyle: "stone", tint: [0.9, 0.85, 0.95] },
    U: { name: "Estufa", floorStyle: "stone", tint: [0.7, 0.9, 0.75] },
    E: { name: "Escadaria principal", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
    v: { name: "Vão da escada do porão", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
  },
  {
    G: { name: "Quarto de hóspedes", floorStyle: "wood", tint: [0.8, 0.85, 1] },
    W: { name: "Banheiro", floorStyle: "stone", tint: [0.75, 0.9, 0.95] },
    B: { name: "Biblioteca", floorStyle: "wood", tint: [0.9, 0.75, 0.6] },
    c: { name: "Corredor do primeiro andar", floorStyle: "rug", tint: [0.85, 0.8, 0.9] },
    P: { name: "Quarto principal", floorStyle: "rug", tint: [0.95, 0.75, 0.85] },
    R: { name: "Sala de costura", floorStyle: "wood", tint: [0.95, 0.85, 0.7] },
    F: { name: "Escada do sótão", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
    v: { name: "Vão da escadaria", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
  },
  {
    A: { name: "Laboratório da bruxa", floorStyle: "stone", tint: [0.7, 0.95, 0.8] },
    S: { name: "Sótão", floorStyle: "wood", tint: [0.8, 0.75, 0.7] },
    n: { name: "Corredor superior", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
    Q: { name: "Quarto da bruxa", floorStyle: "rug", tint: [0.95, 0.65, 0.8] },
    T: { name: "Ateliê de poções", floorStyle: "stone", tint: [0.8, 0.7, 0.95] },
    v: { name: "Vão da escada do sótão", floorStyle: "wood", tint: [0.85, 0.8, 0.9] },
  },
];

export const STAIRS: readonly Stair[] = [
  { id: "escada-porao", fromFloor: -1, cells: [[0, 3], [0, 2], [0, 1]], dir: [0, -1] },
  { id: "escada-principal", fromFloor: 0, cells: [[5, 7], [5, 6], [5, 5]], dir: [0, -1] },
  { id: "escada-sotao", fromFloor: 1, cells: [[10, 6], [9, 6], [8, 6]], dir: [-1, 0] },
];

export const OPENINGS: readonly Opening[] = [
  { floor: -1, a: [1, 3], b: [1, 4], kind: "door" },
  { floor: -1, a: [4, 3], b: [4, 4], kind: "door" },
  { floor: -1, a: [7, 3], b: [7, 4], kind: "door" },
  { floor: -1, a: [10, 3], b: [10, 4], kind: "door" },
  { floor: -1, a: [1, 4], b: [1, 5], kind: "door" },
  { floor: -1, a: [6, 4], b: [6, 5], kind: "door" },
  { floor: -1, a: [10, 4], b: [10, 5], kind: "door" },
  { floor: -1, a: [0, 3], b: [0, 4], kind: "arch" },
  { floor: 0, a: [0, 0], b: [0, 1], kind: "arch" },
  { floor: 0, a: [3, 3], b: [3, 4], kind: "door" },
  { floor: 0, a: [6, 3], b: [6, 4], kind: "door" },
  { floor: 0, a: [10, 3], b: [10, 4], kind: "door" },
  { floor: 0, a: [1, 3], b: [2, 3], kind: "arch" },
  { floor: 0, a: [3, 1], b: [4, 1], kind: "arch" },
  { floor: 0, a: [9, 2], b: [10, 2], kind: "arch" },
  { floor: 0, a: [1, 4], b: [1, 5], kind: "door" },
  { floor: 0, a: [4, 4], b: [4, 5], kind: "arch" },
  { floor: 0, a: [7, 4], b: [7, 5], kind: "arch" },
  { floor: 0, a: [10, 4], b: [10, 5], kind: "door" },
  { floor: 0, a: [2, 6], b: [3, 6], kind: "door" },
  { floor: 0, a: [8, 6], b: [9, 6], kind: "door" },
  { floor: 0, a: [5, 7], b: [5, 8], kind: "arch" },
  { floor: 0, a: [5, 8], b: [5, 9], kind: "door", id: "porta-principal", locked: true },
  { floor: 1, a: [3, 3], b: [3, 4], kind: "door" },
  { floor: 1, a: [1, 3], b: [2, 3], kind: "arch" },
  { floor: 1, a: [6, 3], b: [6, 4], kind: "door" },
  { floor: 1, a: [3, 1], b: [4, 1], kind: "arch" },
  { floor: 1, a: [9, 3], b: [9, 4], kind: "door" },
  { floor: 1, a: [2, 4], b: [2, 5], kind: "door" },
  { floor: 1, a: [8, 4], b: [8, 5], kind: "door" },
  { floor: 1, a: [5, 4], b: [5, 5], kind: "arch" },
  { floor: 1, a: [10, 6], b: [11, 6], kind: "arch" },
  { floor: 2, a: [3, 3], b: [3, 4], kind: "door" },
  { floor: 2, a: [8, 3], b: [8, 4], kind: "door" },
  { floor: 2, a: [3, 4], b: [3, 5], kind: "door" },
  { floor: 2, a: [8, 4], b: [8, 5], kind: "door" },
  { floor: 2, a: [3, 2], b: [4, 2], kind: "arch" },
  { floor: 2, a: [7, 6], b: [8, 6], kind: "arch" },
];

export type HideKind = "armario" | "cama" | "cortina" | "bau" | "atras-movel" | "estante";

export interface HideSpec {
  readonly id: string;
  readonly kind: HideKind;
  readonly floor: number;
  readonly x: number;
  readonly z: number;
  readonly exit: readonly [number, number];
  readonly size?: readonly [number, number, number];
}

const HIDE_KINDS: Readonly<Record<string, HideKind>> = {
  "armario-hospedes": "armario",
  "cama-principal": "cama",
  "bau-sotao": "bau",
  "atras-estante": "atras-movel",
  "armario-escritorio": "armario",
  "cama-bruxa": "cama",
  "armario-costura": "armario",
};

const CURTAIN: HideSpec = { id: "cortina-sala", kind: "cortina", floor: 0, x: 33.6, z: 4.8, exit: [32.4, 4.8], size: [0.4, 2.8, 1.6] };

export interface PropSpec {
  readonly id: string;
  readonly kind: "vaso" | "radio" | "quadro";
  readonly floor: number;
  readonly x: number;
  readonly z: number;
  /** Altura do apoio acima do piso; no quadro, altura do centro. */
  readonly y: number;
  readonly rotY?: number;
  readonly stand?: boolean;
}

export const KEY_SPOTS: readonly { floor: number; x: number; z: number }[] = [
  { floor: -1, x: 4.5, z: 4.5 },
  { floor: -1, x: 31.5, z: 4.5 },
  { floor: -1, x: 1.5, z: 19.5 },
  { floor: -1, x: 16.5, z: 19.5 },
  { floor: 0, x: 1.5, z: 1.5 },
  { floor: 0, x: 1.5, z: 22.5 },
  { floor: 1, x: 1.5, z: 1.5 },
  { floor: 1, x: 34.5, z: 4.5 },
  { floor: 1, x: 1.5, z: 22.5 },
  { floor: 1, x: 4.5, z: 10.5 },
  { floor: 2, x: 3.3, z: 8.7 },
  { floor: 2, x: 25.5, z: 10.5 },
  { floor: 2, x: 1.5, z: 22.5 },
  { floor: 2, x: 34.5, z: 22.5 },
];

export const PROPS: readonly PropSpec[] = [
  { id: "vaso-hall", kind: "vaso", floor: 0, x: 26.47, z: 22.18, y: 0.8 },
  { id: "vaso-jantar", kind: "vaso", floor: 0, x: 23, z: 6, y: 0.82 },
  { id: "vaso-corredor1", kind: "vaso", floor: 1, x: 13.5, z: 12.45, y: 0.8, stand: true },
  { id: "radio-sala", kind: "radio", floor: 0, x: 33, z: 6.6, y: 0.45 },
  { id: "radio-costura", kind: "radio", floor: 1, x: 34.5, z: 17.4, y: 0.7, stand: true },
  { id: "quadro-jantar", kind: "quadro", floor: 0, x: 15, z: 0.17, y: 1.7 },
  { id: "quadro-biblioteca", kind: "quadro", floor: 1, x: 33, z: 11.83, y: 1.7, rotY: Math.PI },
];

export interface RoutineStop {
  readonly floor: number;
  readonly c: number;
  readonly r: number;
  readonly activity: "idle" | "pocao" | "olhar" | "sentar";
  readonly seconds: number;
}

export const WITCH_ROUTINE: readonly RoutineStop[] = [
  { floor: 0, c: 1, r: 1, activity: "pocao", seconds: 5 },
  { floor: 0, c: 6, r: 1, activity: "olhar", seconds: 3 },
  { floor: 0, c: 10, r: 1, activity: "sentar", seconds: 4 },
  { floor: 0, c: 6, r: 6, activity: "olhar", seconds: 2 },
  { floor: 1, c: 3, r: 1, activity: "olhar", seconds: 3 },
  { floor: 1, c: 6, r: 1, activity: "idle", seconds: 4 },
  { floor: 1, c: 2, r: 6, activity: "olhar", seconds: 3 },
  { floor: 1, c: 9, r: 5, activity: "idle", seconds: 3 },
  { floor: 2, c: 9, r: 5, activity: "pocao", seconds: 6 },
  { floor: 2, c: 1, r: 3, activity: "pocao", seconds: 5 },
  { floor: 2, c: 8, r: 3, activity: "olhar", seconds: 3 },
  { floor: 2, c: 2, r: 6, activity: "sentar", seconds: 4 },
  { floor: -1, c: 10, r: 6, activity: "pocao", seconds: 5 },
  { floor: -1, c: 2, r: 1, activity: "olhar", seconds: 3 },
];

export const PLAYER_SPAWNS: readonly (readonly [number, number])[] = [
  [7, 5],
  [8, 5],
  [9, 5],
  [7, 7],
  [11, 7],
];

export const WITCH_START = { floor: 0, c: 1, r: 1 } as const;
export const EXIT_POINT = { x: 5.5 * CELL, z: 9 * CELL } as const;
export const EXIT_RADIUS = 1.2;
export const MAIN_DOOR_ID = "porta-principal";
export const HIDING_SPOTS: readonly HideSpec[] = [...MANSION.esconderijos.map((h) => ({ ...h, kind: HIDE_KINDS[h.id]! })), CURTAIN];
