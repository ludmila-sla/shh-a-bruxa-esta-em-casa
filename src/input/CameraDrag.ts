export interface CameraAngles {
  readonly alpha: number;
  readonly beta: number;
}

export interface CameraDragConfig {
  readonly sensitivity: number;
  readonly minBeta: number;
  readonly maxBeta: number;
}

export const DEFAULT_CAMERA_DRAG: CameraDragConfig = { sensitivity: 0.005, minBeta: 0.4, maxBeta: 1.35 };

export function applyCameraDrag(
  angles: CameraAngles,
  dx: number,
  dy: number,
  config: CameraDragConfig = DEFAULT_CAMERA_DRAG,
): CameraAngles {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return angles;
  const beta = angles.beta - dy * config.sensitivity;
  return {
    alpha: angles.alpha - dx * config.sensitivity,
    beta: Math.min(config.maxBeta, Math.max(config.minBeta, beta)),
  };
}
