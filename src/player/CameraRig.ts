import type { Scene } from "@babylonjs/core/scene";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Ray } from "@babylonjs/core/Culling/ray";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";

export const CAMERA_WALL_MARGIN = 0.25;
export const CAMERA_MIN_RADIUS = 0.3;

/**
 * Distância efetiva da câmera ao foco: encurta até a primeira obstrução (menos a margem), sem passar de `desired`.
 * @param hitDistance distância do foco ao primeiro obstáculo no caminho, ou null se livre
 */
export function clampCameraRadius(
  desired: number,
  hitDistance: number | null,
  margin: number = CAMERA_WALL_MARGIN,
  minRadius: number = CAMERA_MIN_RADIUS,
): number {
  if (hitDistance === null) return desired;
  return Math.min(desired, Math.max(minRadius, hitDistance - margin));
}

export function cameraDirection(alpha: number, beta: number): Vector3 {
  return new Vector3(Math.cos(alpha) * Math.sin(beta), Math.cos(beta), Math.sin(alpha) * Math.sin(beta));
}

export function resolveCameraRadius(
  scene: Scene,
  focus: Vector3,
  alpha: number,
  beta: number,
  desired: number,
  ignored: readonly AbstractMesh[],
): number {
  const ray = new Ray(focus, cameraDirection(alpha, beta), desired + CAMERA_WALL_MARGIN);
  const hit = scene.pickWithRay(ray, (mesh) => mesh.checkCollisions && !ignored.some((ignore) => mesh === ignore || mesh.isDescendantOf(ignore)));
  return clampCameraRadius(desired, hit?.hit ? hit.distance : null);
}

/**
 * Raio máximo da câmera para que ela não ultrapasse o teto.
 * @param focusY altura do ponto focado
 * @param beta ângulo polar da câmera (0 = diretamente acima)
 * @param ceilingY altura da face inferior do teto sobre o jogador
 */
export function capRadiusToCeiling(focusY: number, beta: number, ceilingY: number, desired: number, margin: number = CAMERA_WALL_MARGIN): number {
  const up = Math.cos(beta);
  if (up <= 0.01 || !Number.isFinite(ceilingY)) return desired;
  return Math.min(desired, Math.max(CAMERA_MIN_RADIUS, (ceilingY - margin - focusY) / up));
}
