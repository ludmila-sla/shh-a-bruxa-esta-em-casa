/** Como um personagem enxerga a casa: alcance do lampião, luz ambiente, névoa e abertura da câmera. */
export interface LightProfile {
  readonly lanternRange: number;
  readonly lanternIntensity: number;
  readonly ambientLit: number;
  readonly ambientDark: number;
  readonly fogLit: number;
  readonly fogDark: number;
  readonly fov: number;
}

/** Habilidades e fraquezas de um personagem. */
export interface Traits {
  readonly speed: number;
  readonly quiet: boolean;
  readonly loud: boolean;
  readonly clumsy: boolean;
  readonly easilyScared: boolean;
  readonly keySense: boolean;
  /** Multiplica o alcance da visão da bruxa quando o lampião está aceso. */
  readonly litSight: number;
  /** Distância em que a bruxa percebe o jogador apagado, sem parede no meio. */
  readonly darkSense: number;
  /** Distância em que a bruxa percebe o jogador encostado nela. */
  readonly touchSense: number;
  /** Distância em que a bruxa sente o jogador mesmo através de paredes. */
  readonly presence: number;
  /** Distância máxima em que a bruxa nota o jogador entrando no esconderijo. */
  readonly hideSight: number;
  readonly light: LightProfile;
}

const LIGHT: LightProfile = {
  lanternRange: 9,
  lanternIntensity: 1.5,
  ambientLit: 0.14,
  ambientDark: 0.035,
  fogLit: 0.045,
  fogDark: 0.13,
  fov: 0.8,
};

const BASE: Traits = {
  speed: 1,
  quiet: false,
  loud: false,
  clumsy: false,
  easilyScared: false,
  keySense: false,
  litSight: 1,
  darkSense: 2.5,
  touchSense: 1.5,
  presence: 0,
  hideSight: Number.POSITIVE_INFINITY,
  light: LIGHT,
};

const BY_APPEARANCE: Readonly<Record<string, Partial<Traits>>> = {
  sombra: {
    quiet: true,
    litSight: 0.5,
    darkSense: 1.4,
    touchSense: 1,
    light: { ...LIGHT, lanternRange: 6, lanternIntensity: 1.1, ambientLit: 0.08, ambientDark: 0.02, fogLit: 0.075, fogDark: 0.17 },
  },
  raposa: { speed: 1.15, hideSight: 4 },
  escudeiro: { easilyScared: true },
  urso: {
    loud: true,
    clumsy: true,
    light: { ...LIGHT, lanternRange: 14, lanternIntensity: 1.7, ambientLit: 0.3, ambientDark: 0.26, fogLit: 0.028, fogDark: 0.048, fov: 0.95 },
  },
  lua: { keySense: true, presence: 5 },
};

export function traitsFor(appearanceId: string): Traits {
  return { ...BASE, ...BY_APPEARANCE[appearanceId] };
}
