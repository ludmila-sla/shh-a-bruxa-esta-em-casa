import type { Scene } from "@babylonjs/core/scene";
import { Vector4 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import type { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { paintTexture, darkWood, rug, stoneFloor, wallpaper, windowMoon, woodFloor } from "../../art/Textures";
import { PLAYER_RADIUS } from "../../player/Player";
import { Door } from "../Door";
import type { NoiseSource } from "../../core/Config";
import { BASE_FLOOR, CELL, FLOOR_HEIGHT, ROOMS, type Opening, type RoomInfo } from "./Layout";
import { EMPTY, VOID, type MansionGrid, type WallEdge } from "./Grid";

export const WALL_THICKNESS = 0.24;
export const WALL_COLLIDER_HEIGHT = 2.8;
const ARCH_WIDTH = 1.5;
const ARCH_HEIGHT = 2.5;
const DOOR_WIDTH = 1.1;
const DOOR_HEIGHT = 2.25;
const DOOR_PANEL_THICKNESS = 0.07;
const DOOR_OPEN_ANGLE = Math.PI / 2;
const SLAB_DEPTH = 0.4;
const EXTERIOR_TINT: readonly [number, number, number] = [0.42, 0.4, 0.48];

export interface DoorEntry {
  readonly door: Door;
  readonly floor: number;
  readonly id: string | undefined;
  readonly locked: boolean;
  readonly panel: Mesh;
  setLocked(locked: boolean): void;
}

export interface MansionShell {
  readonly root: TransformNode;
  readonly doors: readonly DoorEntry[];
  readonly colliders: readonly Mesh[];
  readonly drawables: readonly Mesh[];
  /** Esconde o miolo procedural quando os modelos dos cômodos estão carregados. */
  hideInterior(): void;
}

const roomOf = (floor: number, ch: string): RoomInfo | undefined => ROOMS[floor - BASE_FLOOR]?.[ch];

class Batcher {
  private readonly groups = new Map<string, { material: StandardMaterial; meshes: Mesh[] }>();
  readonly merged: Mesh[] = [];

  add(key: string, material: StandardMaterial, mesh: Mesh): void {
    const group = this.groups.get(key);
    if (group) group.meshes.push(mesh);
    else this.groups.set(key, { material, meshes: [mesh] });
  }

  flush(parent: TransformNode, opaque: boolean): void {
    for (const [key, group] of this.groups) {
      const merged = Mesh.MergeMeshes(group.meshes, true, true, undefined, false, false);
      if (!merged) continue;
      merged.name = `mansion-${key}`;
      merged.material = group.material;
      merged.parent = parent;
      merged.isPickable = opaque;
      merged.metadata = { opaque };
      merged.checkCollisions = false;
      merged.freezeWorldMatrix();
      this.merged.push(merged);
    }
    this.groups.clear();
  }
}

export function buildMansionShell(scene: Scene, grid: MansionGrid, noiseFor: (opening: Opening, floor: number) => NoiseSource): MansionShell {
  scene.collisionsEnabled = true;
  const root = new TransformNode("mansion", scene);
  const textures = new Map<string, Texture>();
  const texture = (name: string, paint: Parameters<typeof paintTexture>[4], size = 256): Texture => {
    let tex = textures.get(name);
    if (!tex) {
      tex = paintTexture(scene, name, size, size, paint);
      textures.set(name, tex);
    }
    return tex;
  };
  const materials = new Map<string, StandardMaterial>();
  const material = (key: string, make: () => StandardMaterial): StandardMaterial => {
    let m = materials.get(key);
    if (!m) {
      m = make();
      m.freeze();
      materials.set(key, m);
    }
    return m;
  };
  const tinted = (key: string, tex: Texture, tint: readonly [number, number, number], specular = 0.05): StandardMaterial =>
    material(key, () => {
      const m = new StandardMaterial(key, scene);
      m.diffuseTexture = tex;
      m.diffuseColor = new Color3(tint[0], tint[1], tint[2]);
      m.specularColor = new Color3(specular, specular, specular);
      return m;
    });
  const tintKey = (t: readonly [number, number, number]): string => t.map((v) => v.toFixed(2)).join(",");

  const wallMaterial = (floor: number, ch: string): { key: string; material: StandardMaterial } => {
    const room = roomOf(floor, ch);
    const tint = room && ch !== EMPTY ? room.tint : EXTERIOR_TINT;
    const dim: readonly [number, number, number] = [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8];
    const exterior = ch === EMPTY || !room;
    const tex = exterior ? texture("tex-exterior", stoneFloor) : texture("tex-wallpaper", wallpaper);
    const key = `wall-${exterior ? "ext" : tintKey(dim)}`;
    return { key, material: tinted(key, tex, exterior ? EXTERIOR_TINT : dim, 0.03) };
  };
  const floorMaterial = (floor: number, ch: string): { key: string; material: StandardMaterial } => {
    const room = roomOf(floor, ch) ?? { floorStyle: "wood" as const, tint: [0.8, 0.8, 0.8] as const };
    const tex = room.floorStyle === "stone" ? texture("tex-stone", stoneFloor) : room.floorStyle === "rug" ? texture("tex-rug", rug) : texture("tex-wood", woodFloor);
    const key = `floor-${room.floorStyle}-${tintKey(room.tint)}`;
    return { key, material: tinted(key, tex, room.tint, 0.06) };
  };
  const ceilingMat = tinted("ceiling", texture("tex-ceiling", darkWood), [0.55, 0.5, 0.58], 0);
  const roofMat = tinted("roof", texture("tex-roof", stoneFloor), [0.22, 0.2, 0.28], 0);
  const doorMat = tinted("door", texture("tex-door", darkWood), [0.9, 0.8, 0.7], 0.05);
  const windowMat = material("window", () => {
    const m = new StandardMaterial("window", scene);
    m.diffuseTexture = texture("tex-window", windowMoon, 128);
    m.emissiveTexture = m.diffuseTexture;
    m.disableLighting = true;
    m.backFaceCulling = false;
    return m;
  });

  const visual = new Batcher();
  const windows = new Batcher();
  const colliderBoxes: Mesh[] = [];
  const doors: DoorEntry[] = [];

  const box = (width: number, height: number, depth: number, x: number, y: number, z: number, uvLength: number, y0: number): Mesh => {
    const uv = new Vector4(0, y0 / FLOOR_HEIGHT, uvLength / CELL, (y0 + height) / FLOOR_HEIGHT);
    const mesh = MeshBuilder.CreateBox("b", { width, height, depth, faceUV: [uv, uv, uv, uv, uv, uv] }, scene);
    mesh.position.set(x, y, z);
    mesh.computeWorldMatrix(true);
    return mesh;
  };

  const sideChars = (w: WallEdge): [string, string] =>
    w.orient === "x" ? [grid.charAt(w.floor, w.c - 1, w.r), grid.charAt(w.floor, w.c, w.r)] : [grid.charAt(w.floor, w.c, w.r - 1), grid.charAt(w.floor, w.c, w.r)];

  const addWallPiece = (w: WallEdge, ext: readonly [boolean, boolean], s0: number, s1: number, y0: number, y1: number, sides: readonly [string, string]): void => {
    const len = s1 - s0 + (ext[0] ? WALL_THICKNESS / 2 : 0) + (ext[1] ? WALL_THICKNESS / 2 : 0);
    const mid = (s0 + s1) / 2 + ((ext[1] ? 1 : 0) - (ext[0] ? 1 : 0)) * (WALL_THICKNESS / 4);
    const height = y1 - y0;
    if (height <= 0 || len <= 0) return;
    const base = w.floor * FLOOR_HEIGHT;
    const half = WALL_THICKNESS / 4;
    const thick = WALL_THICKNESS / 2;
    for (let side = 0; side < 2; side++) {
      const offset = (side === 0 ? -1 : 1) * half;
      const { key, material: mat } = wallMaterial(w.floor, sides[side]!);
      const mesh =
        w.orient === "x"
          ? box(thick, height, len, w.c * CELL + offset, base + y0 + height / 2, w.r * CELL + mid, len, y0)
          : box(len, height, thick, w.c * CELL + mid, base + y0 + height / 2, w.r * CELL + offset, len, y0);
      visual.add(key, mat, mesh);
    }
  };

  const addCollider = (w: WallEdge, s0: number, s1: number): void => {
    const len = s1 - s0 + WALL_THICKNESS;
    const mid = (s0 + s1) / 2;
    const base = w.floor * FLOOR_HEIGHT;
    const mesh =
      w.orient === "x"
        ? MeshBuilder.CreateBox("wall-collider", { width: WALL_THICKNESS, height: WALL_COLLIDER_HEIGHT, depth: len }, scene)
        : MeshBuilder.CreateBox("wall-collider", { width: len, height: WALL_COLLIDER_HEIGHT, depth: WALL_THICKNESS }, scene);
    mesh.position.set(w.orient === "x" ? w.c * CELL : w.c * CELL + mid, base + WALL_COLLIDER_HEIGHT / 2, w.orient === "x" ? w.r * CELL + mid : w.r * CELL);
    mesh.computeWorldMatrix(true);
    colliderBoxes.push(mesh);
  };

  const addDoor = (w: WallEdge, opening: Opening): void => {
    const base = w.floor * FLOOR_HEIGHT;
    const centerX = w.orient === "x" ? w.c * CELL : (w.c + 0.5) * CELL;
    const centerZ = w.orient === "x" ? (w.r + 0.5) * CELL : w.r * CELL;
    const hinge = new TransformNode("door-hinge", scene);
    hinge.parent = root;
    const baseAngle = w.orient === "x" ? -Math.PI / 2 : 0;
    hinge.position.set(w.orient === "x" ? centerX : centerX - DOOR_WIDTH / 2, base, w.orient === "x" ? centerZ - DOOR_WIDTH / 2 : centerZ);
    hinge.rotation.y = baseAngle;
    const panel = MeshBuilder.CreateBox("door-panel", { width: DOOR_WIDTH - 0.04, height: DOOR_HEIGHT - 0.04, depth: DOOR_PANEL_THICKNESS }, scene);
    panel.parent = hinge;
    panel.position.set(DOOR_WIDTH / 2, DOOR_HEIGHT / 2, 0);
    panel.material = doorMat;
    panel.checkCollisions = true;
    panel.metadata = { opaque: true };
    const knob = MeshBuilder.CreateSphere("door-knob", { diameter: 0.1 }, scene);
    knob.parent = panel;
    knob.position.set(DOOR_WIDTH / 2 - 0.2, -0.05, DOOR_PANEL_THICKNESS);
    knob.isPickable = false;
    const gold = new StandardMaterial("knob", scene);
    gold.diffuseColor = new Color3(0.8, 0.62, 0.25);
    knob.material = gold;
    const clearance =
      w.orient === "x"
        ? { x: DOOR_PANEL_THICKNESS / 2 + PLAYER_RADIUS, z: DOOR_WIDTH / 2 + PLAYER_RADIUS }
        : { x: DOOR_WIDTH / 2 + PLAYER_RADIUS, z: DOOR_PANEL_THICKNESS / 2 + PLAYER_RADIUS };
    const door = new Door(
      { x: centerX, y: base, z: centerZ },
      noiseFor(opening, w.floor),
      (open) => {
        hinge.rotation.y = baseAngle - (open ? DOOR_OPEN_ANGLE : 0);
        panel.metadata = { opaque: !open };
      },
      clearance,
    );
    let locked = opening.locked ?? false;
    const entry: DoorEntry = {
      door,
      floor: w.floor,
      id: opening.id,
      get locked() {
        return locked;
      },
      panel,
      setLocked(value: boolean) {
        locked = value;
      },
    };
    doors.push(entry);
  };

  const gapPieces = (opening: Opening | undefined): { width: number; height: number } | null => {
    if (!opening) return null;
    return opening.kind === "arch" ? { width: ARCH_WIDTH, height: ARCH_HEIGHT } : { width: DOOR_WIDTH + 0.06, height: DOOR_HEIGHT };
  };

  for (const w of grid.walls) {
    const sides = sideChars(w);
    const gap = gapPieces(w.opening);
    if (!gap) {
      addWallPiece(w, [true, true], 0, CELL, 0, FLOOR_HEIGHT, sides);
      addCollider(w, 0, CELL);
      continue;
    }
    const left = (CELL - gap.width) / 2;
    addWallPiece(w, [true, false], 0, left, 0, FLOOR_HEIGHT, sides);
    addWallPiece(w, [false, true], CELL - left, CELL, 0, FLOOR_HEIGHT, sides);
    addWallPiece(w, [false, false], left, CELL - left, gap.height, FLOOR_HEIGHT, sides);
    addCollider(w, 0, left);
    addCollider(w, CELL - left, CELL);
    if (w.opening!.kind === "door") addDoor(w, w.opening!);
  }

  for (const w of grid.walls) {
    if (w.opening || w.floor < 0) continue;
    const [a, b] = sideChars(w);
    const outside = a === EMPTY ? 0 : b === EMPTY ? 1 : -1;
    if (outside < 0 || (a === EMPTY && b === EMPTY) || a === VOID || b === VOID) continue;
    const inside = outside === 0 ? b : a;
    if (inside === EMPTY) continue;
    const base = w.floor * FLOOR_HEIGHT;
    const offset = WALL_THICKNESS / 2 + 0.01;
    const sign = outside === 0 ? -1 : 1;
    for (const face of [-1, 1] as const) {
      const plane = MeshBuilder.CreatePlane("window", { width: 0.95, height: 1.35, sideOrientation: Mesh.DOUBLESIDE }, scene);
      const cx = w.orient === "x" ? w.c * CELL + face * sign * offset : (w.c + 0.5) * CELL;
      const cz = w.orient === "x" ? (w.r + 0.5) * CELL : w.r * CELL + face * sign * offset;
      plane.position.set(cx, base + 1.65, cz);
      plane.rotation.y = w.orient === "x" ? Math.PI / 2 : 0;
      plane.computeWorldMatrix(true);
      windows.add(face === 1 ? "window-out" : "window-in", windowMat, plane);
    }
  }

  const planeAt = (kind: "up" | "down", x: number, y: number, z: number): Mesh => {
    const plane = MeshBuilder.CreateGround("slab", { width: CELL, height: CELL }, scene);
    plane.position.set(x, y, z);
    if (kind === "down") plane.rotation.x = Math.PI;
    plane.computeWorldMatrix(true);
    return plane;
  };
  const maxRows = Math.max(...grid.rows);
  const top = grid.base + grid.floors;
  for (let g = grid.base; g <= top; g++) {
    for (let r = 0; r < maxRows; r++) {
      for (let c = 0; c < 12; c++) {
        if (!grid.slabAt(g, c, r)) continue;
        const x = (c + 0.5) * CELL;
        const z = (r + 0.5) * CELL;
        const ground = g < top ? grid.charAt(g, c, r) : EMPTY;
        if (ground !== EMPTY && ground !== VOID) {
          const f = floorMaterial(g, ground);
          visual.add(`${f.key}-${g}`, f.material, planeAt("up", x, g * FLOOR_HEIGHT, z));
        } else {
          visual.add("roof", roofMat, planeAt("up", x, g * FLOOR_HEIGHT, z));
        }
        if (g > grid.base && grid.charAt(g - 1, c, r) !== EMPTY) {
          visual.add("ceiling", ceilingMat, planeAt("down", x, g * FLOOR_HEIGHT - SLAB_DEPTH, z));
        }
      }
    }
  }

  visual.flush(root, true);
  windows.flush(root, false);

  const colliders = colliderBoxes.length > 0 ? mergeColliders(colliderBoxes, root) : [];
  const drawables = [...visual.merged, ...windows.merged];
  const hideInterior = (): void => {
    for (const mesh of drawables) if (/^mansion-(floor-|ceiling|window-in|wall-(?!ext))/.test(mesh.name)) mesh.isVisible = false;
  };
  return { root, doors, colliders, drawables, hideInterior };
}

function mergeColliders(boxes: Mesh[], parent: TransformNode): Mesh[] {
  const merged = Mesh.MergeMeshes(boxes, true, true, undefined, true, false);
  if (!merged) return [];
  merged.name = "mansion-colliders";
  merged.parent = parent;
  merged.isVisible = false;
  merged.checkCollisions = true;
  merged.isPickable = true;
  merged.metadata = { opaque: true };
  merged.freezeWorldMatrix();
  merged.refreshBoundingInfo();
  return [merged];
}
