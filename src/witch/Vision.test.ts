import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Config } from "../core/Config";
import { Player } from "../player/Player";
import { buildGreyboxLevel } from "../world/Level";
import { isWithinCone } from "./Vision";
import { Witch } from "./Witch";

const eye = { x: 0, z: 0 };
const params = { distance: 10, halfAngleDegrees: 45 };

describe("isWithinCone (yaw 0 = olhando para +z)", () => {
  it("vê à frente dentro do alcance", () => {
    expect(isWithinCone(eye, 0, { x: 0, z: 5 }, params)).toBe(true);
  });
  it("não vê atrás", () => {
    expect(isWithinCone(eye, 0, { x: 0, z: -5 }, params)).toBe(false);
  });
  it("não vê além do alcance, vê no limite", () => {
    expect(isWithinCone(eye, 0, { x: 0, z: 10.1 }, params)).toBe(false);
    expect(isWithinCone(eye, 0, { x: 0, z: 10 }, params)).toBe(true);
  });
  it("respeita o ângulo: 44 graus vê, 46 não vê, 45 vê (limite)", () => {
    const at = (deg: number) => ({ x: 5 * Math.sin((deg * Math.PI) / 180), z: 5 * Math.cos((deg * Math.PI) / 180) });
    expect(isWithinCone(eye, 0, at(44), params)).toBe(true);
    expect(isWithinCone(eye, 0, at(45), params)).toBe(true);
    expect(isWithinCone(eye, 0, at(46), params)).toBe(false);
  });
  it("acompanha a rotação da bruxa", () => {
    expect(isWithinCone(eye, Math.PI / 2, { x: 5, z: 0 }, params)).toBe(true);
    expect(isWithinCone(eye, Math.PI / 2, { x: 0, z: 5 }, params)).toBe(false);
  });
  it("usa o alcance e o ângulo da Config por padrão", () => {
    expect(isWithinCone(eye, 0, { x: 0, z: Config.witch.vision.distance - 0.1 })).toBe(true);
    expect(isWithinCone(eye, 0, { x: 0, z: Config.witch.vision.distance + 0.1 })).toBe(false);
  });
});

function setup() {
  const scene = new Scene(new NullEngine());
  new FreeCamera("test-camera", Vector3.Zero(), scene);
  const level = buildGreyboxLevel(scene);
  const witch = new Witch(scene, level.witchWaypoints);
  const player = new Player(scene, level.spawn);
  return { scene, level, witch, player };
}

describe("Witch.canSee (raycast)", () => {
  it("vê o jogador com linha livre no cone", () => {
    const { scene, witch, player } = setup();
    witch.mesh.position = new Vector3(-6, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(-2, 0.9, 0);
    scene.render();
    expect(witch.canSee(player.mesh)).toBe(true);
  });

  it("não vê com a porta fechada entre os dois, mas vê com ela aberta", () => {
    const { scene, level, witch, player } = setup();
    witch.mesh.position = new Vector3(-3, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(4, 0.9, 0);
    scene.render();
    expect(witch.canSee(player.mesh)).toBe(false);
    level.door.toggle({ record: () => ({}) } as never, { play: () => {} }, "test", 0);
    scene.render();
    expect(witch.canSee(player.mesh)).toBe(true);
  });

  it("não vê com parede entre os dois", () => {
    const { scene, witch, player } = setup();
    witch.mesh.position = new Vector3(-4, 0.95, 2);
    witch.mesh.rotation.y = 0;
    player.mesh.position = new Vector3(-4, 0.9, 6);
    scene.render();
    expect(witch.canSee(player.mesh)).toBe(false);
  });

  it("não vê o jogador atrás dela", () => {
    const { scene, witch, player } = setup();
    witch.mesh.position = new Vector3(-6, 0.95, 0);
    witch.mesh.rotation.y = -Math.PI / 2;
    player.mesh.position = new Vector3(-2, 0.9, 0);
    scene.render();
    expect(witch.canSee(player.mesh)).toBe(false);
  });
});
