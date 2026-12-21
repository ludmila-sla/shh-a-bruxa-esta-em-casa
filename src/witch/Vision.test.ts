import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Config } from "../core/Config";
import { Player } from "../player/Player";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { buildGrid } from "../world/mansion/Grid";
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
  const grid = buildGrid();
  const witch = new Witch(scene, grid, []);
  const player = new Player(scene, { x: 0, z: 0 });
  const sight = () => ({ mesh: player.mesh, hidden: player.isHidden });
  return { scene, witch, player, sight };
}

function wall(scene: Scene, x: number, z: number, w: number, d: number, opaque: boolean) {
  const box = MeshBuilder.CreateBox("wall", { width: w, height: 3, depth: d }, scene);
  box.position.set(x, 1.5, z);
  box.metadata = { opaque };
  return box;
}

describe("Witch.canSee (raycast)", () => {
  it("vê o jogador com linha livre no cone", () => {
    const { scene, witch, player, sight } = setup();
    witch.mesh.position = new Vector3(-6, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(-2, 0.9, 0);
    scene.render();
    expect(witch.canSee(sight())).toBe(true);
  });

  it("não vê com parede opaca entre os dois", () => {
    const { scene, witch, player, sight } = setup();
    wall(scene, 0, 0, 0.2, 4, true);
    witch.mesh.position = new Vector3(-3, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(4, 0.9, 0);
    scene.render();
    expect(witch.canSee(sight())).toBe(false);
  });

  it("obstáculo sem opaque (porta aberta, colisor) não bloqueia a visão", () => {
    const { scene, witch, player, sight } = setup();
    const box = wall(scene, 0, 0, 0.2, 4, false);
    box.checkCollisions = true;
    witch.mesh.position = new Vector3(-3, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(4, 0.9, 0);
    scene.render();
    expect(witch.canSee(sight())).toBe(true);
  });

  it("não vê o jogador atrás dela", () => {
    const { scene, witch, player, sight } = setup();
    witch.mesh.position = new Vector3(-6, 0.95, 0);
    witch.mesh.rotation.y = -Math.PI / 2;
    player.mesh.position = new Vector3(-2, 0.9, 0);
    scene.render();
    expect(witch.canSee(sight())).toBe(false);
  });

  it("agachar reduz o alcance da visão e correr aumenta", () => {
    const { scene, witch, player, sight } = setup();
    witch.mesh.position = new Vector3(-8, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(-2.5, 0.9, 0);
    scene.render();
    expect(witch.canSee(sight(), 1)).toBe(true);
    expect(witch.canSee(sight(), 0.5)).toBe(false);
  });

  it("escondido nunca é visto e andar diferente é ignorado", () => {
    const { scene, witch, player } = setup();
    witch.mesh.position = new Vector3(-6, 0.95, 0);
    witch.mesh.rotation.y = Math.PI / 2;
    player.mesh.position = new Vector3(-2, 0.9, 0);
    scene.render();
    expect(witch.canSee({ mesh: player.mesh, hidden: true })).toBe(false);
    player.mesh.position = new Vector3(-2, 4.3, 0);
    expect(witch.canSee({ mesh: player.mesh, hidden: false })).toBe(false);
  });
});
