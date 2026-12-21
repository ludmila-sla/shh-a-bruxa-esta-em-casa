import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { buildGreyboxLevel } from "../world/Level";
import { Player } from "./Player";

function setup() {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  new FreeCamera("test-camera", Vector3.Zero(), scene);
  const level = buildGreyboxLevel(scene);
  const player = new Player(scene, level.spawn);
  return { scene, player, level };
}

describe("colisões do greybox", () => {
  it("não atravessa a parede norte da sala", () => {
    const { scene, player } = setup();
    for (let i = 0; i < 120; i++) {
      player.move({ x: 0, z: 0.1 }, 0.016);
      scene.render();
    }
    expect(player.mesh.position.z).toBeLessThan(4 - 0.15 + 0.01);
  });

  it("não atravessa móvel e desliza ao longo da quina", () => {
    const { scene, player } = setup();
    player.mesh.position = new Vector3(-2, 0.9, 0);
    for (let i = 0; i < 80; i++) {
      player.move({ x: 0, z: -0.1 }, 0.016);
      scene.render();
    }
    expect(player.mesh.position.z).toBeGreaterThan(-3 + 0.4 + 0.4 - 0.05);
    const before = player.mesh.position.x;
    for (let i = 0; i < 20; i++) {
      player.move({ x: -0.1, z: -0.1 }, 0.016);
      scene.render();
    }
    expect(player.mesh.position.x).toBeLessThan(before);
  });

  it("a porta fechada bloqueia a passagem", () => {
    const { scene, player } = setup();
    for (let i = 0; i < 300; i++) {
      player.move({ x: 0.1, z: 0 }, 0.016);
      scene.render();
    }
    expect(player.mesh.position.x).toBeLessThan(0);
  });

  it("atravessa a porta aberta para o corredor mas não a parede do fundo", () => {
    const { scene, player, level } = setup();
    level.door.toggle({ record: () => ({}) } as never, { play: () => {} }, "test", 0);
    player.reset(new Vector3(-3, 0, 0));
    for (let i = 0; i < 300; i++) {
      player.move({ x: 0.1, z: 0 }, 0.016);
      scene.render();
    }
    expect(player.mesh.position.x).toBeGreaterThan(5);
    expect(player.mesh.position.x).toBeLessThan(12 - 0.15 + 0.01);
  });
});
