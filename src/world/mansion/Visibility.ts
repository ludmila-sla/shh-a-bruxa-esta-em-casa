import { CELL, FLOOR_HEIGHT, STAIRS } from "./Layout";

const STAIR_MARGIN = 4.5;
const ON_STAIR = 0.15;

/** Andares que precisam ser desenhados para quem está nesta posição. */
export function visibleFloors(focus: { x: number; y: number; z: number }): number[] {
  const level = focus.y / FLOOR_HEIGHT;
  const floor = Math.floor(level + 0.02);
  if (level - floor > ON_STAIR) return [floor, floor + 1];
  const floors = [floor];
  for (const stair of STAIRS) {
    const other = stair.fromFloor === floor ? floor + 1 : stair.fromFloor === floor - 1 ? floor - 1 : null;
    if (other === null) continue;
    const xs = stair.cells.map(([c]) => c * CELL);
    const zs = stair.cells.map(([, r]) => r * CELL);
    const dx = Math.max(Math.min(...xs) - focus.x, 0, focus.x - Math.max(...xs) - CELL);
    const dz = Math.max(Math.min(...zs) - focus.z, 0, focus.z - Math.max(...zs) - CELL);
    if (Math.hypot(dx, dz) <= STAIR_MARGIN && !floors.includes(other)) floors.push(other);
  }
  return floors;
}
