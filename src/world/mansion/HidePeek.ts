import { FLOOR_HEIGHT, type HideKind, type HideSpec } from "./Layout";

/** Distância do ponto escondido até a face do móvel, altura dos olhos e altura para onde se olha. */
const PEEK: Readonly<Record<HideKind, { readonly front: number; readonly eye: number; readonly aim: number }>> = {
  armario: { front: 0.45, eye: 1.45, aim: 1.15 },
  estante: { front: 0.45, eye: 1.45, aim: 1.15 },
  "atras-movel": { front: 0.3, eye: 1.35, aim: 1.15 },
  cortina: { front: 0.3, eye: 1.45, aim: 1.15 },
  bau: { front: 0.6, eye: 0.85, aim: 1 },
  cama: { front: 0.85, eye: 0.35, aim: 0.8 },
};

const WITCH_DISTANCE = 1.3;

export interface HidePeek {
  readonly camera: { readonly x: number; readonly y: number; readonly z: number };
  readonly target: { readonly x: number; readonly y: number; readonly z: number };
  /** Onde a bruxa para quando vem olhar este esconderijo. */
  readonly stand: { readonly x: number; readonly z: number };
}

export function hidePeek(spec: HideSpec): HidePeek {
  const dx = spec.exit[0] - spec.x;
  const dz = spec.exit[1] - spec.z;
  const length = Math.hypot(dx, dz) || 1;
  const along = (distance: number): { x: number; z: number } => ({ x: spec.x + (dx / length) * distance, z: spec.z + (dz / length) * distance });
  const { front, eye, aim } = PEEK[spec.kind];
  const floorY = spec.floor * FLOOR_HEIGHT;
  const stand = along(front + WITCH_DISTANCE);
  return {
    camera: { ...along(front), y: floorY + eye },
    target: { ...stand, y: floorY + aim },
    stand,
  };
}
