import data from "./mansao.json";

/** Caixa de colisão de um móvel: x0, z0, x1, z1 e altura acima do piso. */
export type ColliderBox = readonly [number, number, number, number, number];

export interface MansionMaterial {
  readonly cor: readonly [number, number, number];
  readonly metal: number;
  readonly rug: number;
  readonly tex?: string;
  readonly relevo?: number;
  readonly emissivo?: readonly [number, number, number];
  readonly forca?: number;
}

export interface MansionFloor {
  readonly floor: number;
  readonly colisores: readonly ColliderBox[];
  readonly luzes: readonly { readonly x: number; readonly y: number; readonly z: number; readonly energia: number }[];
}

export interface MansionHide {
  readonly id: string;
  readonly floor: number;
  readonly x: number;
  readonly z: number;
  readonly exit: readonly [number, number];
}

export interface MansionData {
  readonly materiais: Readonly<Record<string, MansionMaterial>>;
  readonly andares: Readonly<Record<string, MansionFloor>>;
  readonly esconderijos: readonly MansionHide[];
}

export const MANSION = data as unknown as MansionData;

const TALL_HEIGHT = 1.4;
const MAX_COLLIDER = 2.6;
const MIN_COLLIDER = 0.9;

/** Altura de colisão de um móvel e se ele bloqueia a visão da bruxa. */
export const furnitureCollider = (top: number): { readonly height: number; readonly opaque: boolean } => {
  const opaque = top >= TALL_HEIGHT;
  return { opaque, height: opaque ? Math.min(top, MAX_COLLIDER) : Math.max(top, MIN_COLLIDER) };
};
