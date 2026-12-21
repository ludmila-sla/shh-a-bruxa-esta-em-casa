import { Config } from "../core/Config";
import type { Point2 } from "./WitchAI";

export interface VisionParams {
  readonly distance: number;
  readonly halfAngleDegrees: number;
}

export const defaultVision: VisionParams = Config.witch.vision;

export function isWithinCone(eye: Point2, yaw: number, target: Point2, params: VisionParams = defaultVision): boolean {
  const dx = target.x - eye.x;
  const dz = target.z - eye.z;
  const distance = Math.hypot(dx, dz);
  if (distance > params.distance) return false;
  if (distance === 0) return true;
  const cosine = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / distance;
  const limit = Math.cos((params.halfAngleDegrees * Math.PI) / 180);
  return cosine >= limit - 1e-9;
}
