import { Config } from "./Config";

export function hardwareScalingLevel(
  devicePixelRatio: number,
  touch: boolean,
  maxResolution: number = Config.render.touchMaxResolution,
): number {
  if (!touch) return 1;
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return 1 / Math.min(ratio, maxResolution);
}

export function isPortrait(width: number, height: number): boolean {
  return height > width;
}
