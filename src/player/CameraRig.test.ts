import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { buildGreyboxLevel } from "../world/Level";
import { Player } from "./Player";
import { CAMERA_MIN_RADIUS, CAMERA_WALL_MARGIN, capRadiusToCeiling, clampCameraRadius, resolveCameraRadius } from "./CameraRig";

const ALPHA = -Math.PI / 2;
const BETA = Math.PI / 3;
const DESIRED = 3.5;

function setup() {
  const scene = new Scene(new NullEngine());
  new FreeCamera("test-camera", Vector3.Zero(), scene);
  const level = buildGreyboxLevel(scene);
  const player = new Player(scene, level.spawn);
  scene.render();
  return { scene, player };
}

function cameraZ(player: Player, radius: number, alpha = ALPHA, beta = BETA): number {
  return player.cameraFocus.getAbsolutePosition().z + radius * Math.sin(alpha) * Math.sin(beta);
}

describe("clampCameraRadius", () => {
  it("mantém a distância desejada sem obstáculo", () => {
    expect(clampCameraRadius(3.5, null)).toBe(3.5);
    expect(clampCameraRadius(3.5, 10)).toBe(3.5);
  });
  it("encurta até o obstáculo menos a margem e respeita o mínimo", () => {
    expect(clampCameraRadius(3.5, 2)).toBeCloseTo(2 - CAMERA_WALL_MARGIN);
    expect(clampCameraRadius(3.5, 0.1)).toBe(CAMERA_MIN_RADIUS);
  });
});

describe("câmera contra paredes (REV-005)", () => {
  it("no spawn a câmera fica dentro da sala", () => {
    const { scene, player } = setup();
    const focus = player.cameraFocus.getAbsolutePosition();
    const radius = resolveCameraRadius(scene, focus, ALPHA, BETA, DESIRED, [player.mesh]);
    expect(cameraZ(player, radius)).toBeGreaterThan(-4 + 0.15);
  });

  it("encostado na parede sul a câmera não passa para fora", () => {
    const { scene, player } = setup();
    player.mesh.position = new Vector3(-3, 0.9, -3.4);
    scene.render();
    const focus = player.cameraFocus.getAbsolutePosition();
    const radius = resolveCameraRadius(scene, focus, ALPHA, BETA, DESIRED, [player.mesh]);
    expect(cameraZ(player, radius)).toBeGreaterThan(-4 + 0.15);
    expect(radius).toBeLessThan(DESIRED);
  });

  it("com câmera baixa (beta 1.3) também fica dentro da sala", () => {
    const { scene, player } = setup();
    player.mesh.position = new Vector3(-3, 0.9, -3.4);
    scene.render();
    const focus = player.cameraFocus.getAbsolutePosition();
    const radius = resolveCameraRadius(scene, focus, ALPHA, 1.3, DESIRED, [player.mesh]);
    expect(cameraZ(player, radius, ALPHA, 1.3)).toBeGreaterThan(-4 + 0.15);
  });

  it("no meio da sala mantém o raio desejado", () => {
    const { scene, player } = setup();
    player.mesh.position = new Vector3(-4, 0.9, 0);
    scene.render();
    const focus = player.cameraFocus.getAbsolutePosition();
    expect(resolveCameraRadius(scene, focus, ALPHA, BETA, DESIRED, [player.mesh])).toBe(DESIRED);
  });
});


describe("capRadiusToCeiling", () => {
  it("não limita sem teto ou com a câmera abaixo do foco", () => {
    expect(capRadiusToCeiling(1, 0.5, Number.POSITIVE_INFINITY, 3.5)).toBe(3.5);
    expect(capRadiusToCeiling(1, 2, 3, 3.5)).toBe(3.5);
  });

  it("encurta o raio para que a câmera fique abaixo do teto", () => {
    const radius = capRadiusToCeiling(1.4, 0.4, 3, 3.5);
    expect(radius).toBeLessThan(3.5);
    expect(1.4 + radius * Math.cos(0.4)).toBeLessThanOrEqual(3 - 0.25 + 1e-9);
  });

  it("respeita o raio mínimo", () => {
    expect(capRadiusToCeiling(2.9, 0.4, 3, 3.5)).toBe(0.3);
  });
});
