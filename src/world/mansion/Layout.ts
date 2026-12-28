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
  readonly rotY: number;
  readonly model?: string;
  readonly size: readonly [number, number, number];
}

const RAW_HIDING_SPOTS: readonly HideSpec[] = [
  { id: "armario-hospedes", kind: "armario", floor: 1, x: 1.2, z: 0.8, exit: [1.2, 2.2], rotY: 0, model: "cabinet_medium", size: [1.4, 2.2, 0.9] },
  { id: "cama-principal", kind: "cama", floor: 1, x: 1.6, z: 11.2, exit: [3.6, 11.2], rotY: Math.PI / 2, model: "bed_double_A", size: [2.2, 1.0, 1.9] },
  { id: "cortina-sala", kind: "cortina", floor: 0, x: 22.4, z: 3.2, exit: [20.6, 3.2], rotY: -Math.PI / 2, size: [0.4, 2.8, 1.6] },
  { id: "bau-sotao", kind: "bau", floor: 2, x: 17.4, z: 6.0, exit: [15.6, 6.0], rotY: -Math.PI / 2, model: "cabinet_small", size: [0.9, 1.1, 0.9] },
  { id: "atras-estante", kind: "atras-movel", floor: 1, x: 17.0, z: 0.9, exit: [17.0, 2.4], rotY: 0, model: "shelf_B_large_decorated", size: [2.4, 2.2, 0.9] },
  { id: "armario-escritorio", kind: "armario", floor: 0, x: 0.9, z: 11.0, exit: [2.6, 11.0], rotY: Math.PI / 2, model: "cabinet_medium_decorated", size: [1.4, 2.2, 0.9] },
  { id: "cama-bruxa", kind: "cama", floor: 2, x: 1.6, z: 11.2, exit: [3.6, 11.2], rotY: Math.PI / 2, model: "bed_single_B", size: [2.2, 1.0, 1.2] },
  { id: "armario-costura", kind: "armario", floor: 1, x: 13.0, z: 11.0, exit: [13.0, 9.6], rotY: Math.PI, model: "cabinet_medium", size: [1.4, 2.2, 0.9] },
];

export interface Decor {
  readonly model: string;
  readonly pack: "furniture" | "halloween";
  readonly floor: number;
  readonly x: number;
  readonly z: number;
  readonly rotY?: number;
  readonly scale?: number;
  readonly lamp?: boolean;
  readonly solid?: readonly [number, number];
  readonly y?: number;
}

const D = (pack: Decor["pack"], model: string, floor: number, x: number, z: number, rotY = 0, extra: Partial<Decor> = {}): Decor => ({
  pack,
  model,
  floor,
  x,
  z,
  rotY,
  ...extra,
});
const F = (model: string, floor: number, x: number, z: number, rotY = 0, extra: Partial<Decor> = {}): Decor => D("furniture", model, floor, x, z, rotY, extra);
const H = (model: string, floor: number, x: number, z: number, rotY = 0, extra: Partial<Decor> = {}): Decor => D("halloween", model, floor, x, z, rotY, extra);

const RAW_DECOR: readonly Decor[] = [
  F("table_medium_long", 0, 12, 3, 0, { solid: [3.2, 1.2] }),
  F("chair_A", 0, 10.6, 3, Math.PI / 2),
  F("chair_A", 0, 13.4, 3, -Math.PI / 2),
  H("candle_triple", 0, 12, 3, 0, { y: 0.85, lamp: true }),
  F("shelf_A_big", 0, 9.4, 0.7, 0, { solid: [2, 0.7] }),
  F("table_medium", 0, 3, 3, 0, { solid: [1.6, 1.2] }),
  F("shelf_B_small_decorated", 0, 2.7, 4.2, Math.PI / 2, { solid: [0.7, 1.6] }),
  H("candle", 0, 3, 3, 0, { y: 0.85, lamp: true }),
  F("couch", 0, 21, 1.4, 0, { solid: [2.4, 1.0] }),
  F("armchair", 0, 18.8, 5, Math.PI * 0.75),
  F("table_low", 0, 21, 5, 0, { solid: [1.4, 0.9] }),
  F("rug_rectangle_A", 0, 21, 4.4),
  F("lamp_standing", 0, 23.2, 1.0, 0, { lamp: true }),
  F("pictureframe_large_A", 0, 21, 0.2, 0, { y: 1.7 }),
  F("pictureframe_medium", 0, 12, 0.2, 0, { y: 1.8 }),
  F("table_medium", 0, 3.4, 12.4, 0, { solid: [1.6, 1.2] }),
  F("chair_B", 0, 3.4, 13.6, Math.PI),
  F("shelf_A_big", 0, 4.6, 10.4, Math.PI / 2, { solid: [0.7, 2] }),
  H("pumpkin_orange_jackolantern", 0, 17, 10, 0, { lamp: true, y: 0 }),
  H("pumpkin_orange", 0, 19, 12.4, 0),
  H("pillar", 0, 8.2, 15.4),
  H("pillar", 0, 13.8, 15.4),
  H("lantern_standing", 0, 10.4, 16.4, 0, { lamp: true }),
  F("pictureframe_large_B", 0, 11, 10.2, 0, { y: 1.7 }),
  F("rug_oval_A", 0, 11, 14),
  F("table_small", 0, 21.4, 14.4, 0, { solid: [1, 1] }),
  H("skull_candle", 0, 21.4, 14.4, 0, { y: 0.7, lamp: true }),
  H("pumpkin_orange", 0, 11, 24, 0),
  H("pumpkin_yellow_small", 0, 8.4, 20.5, 0),
  H("lantern_standing", 0, 7.2, 20.5, 0, { lamp: true }),
  H("pumpkin_orange_jackolantern", 0, 14.6, 20.5, 0, { lamp: true }),
  F("bed_single_A", 1, 1.4, 4.4, Math.PI / 2, { solid: [1.2, 2.2] }),
  F("table_small", 1, 5, 0.8, 0, { solid: [1, 1] }),
  H("candle", 1, 5, 0.8, 0, { y: 0.78, lamp: true }),
  F("shelf_B_large_decorated", 1, 12, 0.9, 0, { solid: [2.4, 0.9] }),
  F("shelf_A_big", 1, 14.2, 0.9, 0, { solid: [2, 0.7] }),
  F("shelf_B_small_decorated", 1, 21.6, 3.2, -Math.PI / 2, { solid: [0.7, 1.6] }),
  F("table_medium", 1, 14, 5, 0, { solid: [1.6, 1.2] }),
  F("book_set", 1, 14, 5, 0, { y: 0.8 }),
  F("chair_A", 1, 14, 6.3, Math.PI),
  F("armchair", 1, 20, 6, Math.PI * 1.25),
  F("lamp_standing", 1, 22.6, 6.8, 0, { lamp: true }),
  F("pictureframe_large_A", 1, 14, 0.2, 0, { y: 1.8 }),
  F("rug_rectangle_A", 1, 12, 8.8, 0),
  F("cabinet_small", 1, 1.0, 14.2, Math.PI / 2, { solid: [1, 1] }),
  F("pictureframe_large_B", 1, 6, 10.2, 0, { y: 1.8 }),
  F("lamp_table", 1, 1, 12.4, 0, { lamp: true, y: 0.85 }),
  F("rug_oval_A", 1, 5.4, 12.8),
  F("table_medium", 1, 15.2, 12.4, 0, { solid: [1.6, 1.2] }),
  F("chair_stool", 1, 15.2, 13.4, Math.PI),
  F("couch", 1, 21, 11.4, Math.PI, { solid: [2.4, 1] }),
  F("table_small", 1, 17.4, 10.6, 0, { solid: [1, 1] }),
  H("candle_triple", 1, 17.4, 10.6, 0, { y: 0.78, lamp: true }),
  F("table_medium_long", 2, 10, 6, 0, { solid: [3.2, 1.2] }),
  H("candle_triple", 2, 10, 6, 0, { y: 0.85, lamp: true }),
  H("skull", 2, 11, 6, 0, { y: 0.85 }),
  H("bone_A", 2, 9, 6, 0, { y: 0.85 }),
  F("shelf_A_big", 2, 0.9, 4.6, 0, { solid: [2, 0.7] }),
  F("shelf_B_small_decorated", 2, 5.4, 4.6, 0, { solid: [1.4, 0.6] }),
  F("table_small", 2, 3.6, 5.8, 0, { solid: [1, 1] }),
  H("candle", 2, 3.6, 5.8, 0, { y: 0.78, lamp: true }),
  H("coffin", 2, 14.4, 6.8, Math.PI / 2, { solid: [1, 2.4] }),
  H("shrine_candles", 2, 21, 5.6, 0, { lamp: true, solid: [1.2, 1.2] }),
  F("shelf_B_large_decorated", 2, 20, 4.6, 0, { solid: [2.4, 0.9] }),
  H("ribcage", 2, 16.4, 4.6, 0, { y: 0 }),
  F("armchair", 2, 4.6, 6, Math.PI / 2),
  F("rug_oval_A", 2, 5, 12),
  F("bed_single_A", 2, 4.2, 12.6, 0, { solid: [1.2, 2.2] }),
  H("plaque_candles", 2, 8, 10.4, 0, { y: 1.2, lamp: true }),
  F("table_medium", 2, 20, 11, 0, { solid: [1.6, 1.2] }),
  H("candle_thin", 2, 20, 11, 0, { y: 0.8, lamp: true }),
  F("book_set", 2, 20.6, 11, 0, { y: 0.8 }),
  F("pictureframe_large_A", 2, 14, 10.2, 0, { y: 1.8 }),
];

export interface ItemSpec {
  readonly id: string;
  readonly kind: "chave";
  readonly floor: number;
  readonly x: number;
  readonly z: number;
}

const RAW_KEY_ITEM: ItemSpec = { id: "chave-mansao", kind: "chave", floor: 2, x: 2.2, z: 5.8 };

export interface PropSpec {
  readonly id: string;
  readonly kind: "vaso" | "radio" | "quadro";
  readonly floor: number;
  readonly x: number;
  readonly z: number;
}

const RAW_PROPS: readonly PropSpec[] = [
  { id: "vaso-hall", kind: "vaso", floor: 0, x: 15.6, z: 10.6 },
  { id: "vaso-jantar", kind: "vaso", floor: 0, x: 8.8, z: 6.8 },
  { id: "vaso-corredor1", kind: "vaso", floor: 1, x: 10.4, z: 8.8 },
  { id: "radio-sala", kind: "radio", floor: 0, x: 22.6, z: 6.8 },
  { id: "radio-costura", kind: "radio", floor: 1, x: 23, z: 11.6 },
  { id: "quadro-jantar", kind: "quadro", floor: 0, x: 8.6, z: 0.4 },
  { id: "quadro-biblioteca", kind: "quadro", floor: 1, x: 18, z: 0.4 },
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
export const EXIT_POINT = { x: 11 * WORLD_SCALE, z: 20.6 * WORLD_SCALE } as const;
export const MAIN_DOOR_ID = "porta-principal";

const K = WORLD_SCALE;
export const HIDING_SPOTS: readonly HideSpec[] = RAW_HIDING_SPOTS.map((h) => ({ ...h, x: h.x * K, z: h.z * K, exit: [h.exit[0] * K, h.exit[1] * K] as const }));
export const DECOR: readonly Decor[] = RAW_DECOR.map((d) => ({ ...d, x: d.x * K, z: d.z * K }));
export const KEY_ITEM: ItemSpec = { ...RAW_KEY_ITEM, x: RAW_KEY_ITEM.x * K, z: RAW_KEY_ITEM.z * K };
export const PROPS: readonly PropSpec[] = RAW_PROPS.map((p) => ({ ...p, x: p.x * K, z: p.z * K }));
