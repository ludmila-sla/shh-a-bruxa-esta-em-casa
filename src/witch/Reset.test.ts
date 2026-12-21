import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Player, PLAYER_HEIGHT } from "../player/Player";
import { buildGreyboxLevel } from "../world/Level";
import { isDetected } from "../core/GameState";
import { Witch } from "./Witch";

function setup() {
  const scene = new Scene(new NullEngine());
  const level = buildGreyboxLevel(scene);
  const player = new Player(scene, level.spawn);
  const witch = new Witch(scene, level.witchWaypoints);
  return { scene, level, player, witch };
}

describe("reset de jogador e bruxa", () => {
  it("escondido fica invisível sem colisão; revelar devolve na saída", () => {
    const { level, player } = setup();
    player.hideAt(level.hidingSpot.position);
    expect(player.isHidden).toBe(true);
    expect(player.mesh.isVisible).toBe(false);
    expect(player.mesh.checkCollisions).toBe(false);
    player.revealAt(level.hidingSpot.exitPoint);
    expect(player.isHidden).toBe(false);
    expect(player.mesh.isVisible).toBe(true);
    expect(player.mesh.checkCollisions).toBe(true);
    expect(player.mesh.position.x).toBeCloseTo(level.hidingSpot.exitPoint.x);
    expect(player.mesh.position.z).toBeCloseTo(level.hidingSpot.exitPoint.z);
  });

  it("reset recoloca jogador e bruxa e desfaz o esconderijo", () => {
    const { level, player, witch } = setup();
    player.hideAt(level.hidingSpot.position);
    witch.mesh.position = new Vector3(9, 1, 0);
    witch.mesh.rotation.y = 2;
    player.reset(level.spawn);
    witch.reset();
    expect(player.isHidden).toBe(false);
    expect(player.mesh.position.x).toBeCloseTo(level.spawn.x);
    expect(player.mesh.position.y).toBeCloseTo(PLAYER_HEIGHT / 2);
    expect(witch.position).toEqual({ x: level.witchWaypoints[0]!.x, z: level.witchWaypoints[0]!.z });
    expect(witch.mesh.rotation.y).toBe(0);
  });

  it("TEST-011: bruxa em frente ao armário vê o jogador na saída, mas não escondido", () => {
    const { level, player, witch } = setup();
    witch.mesh.position = new Vector3(-6.5, 0.95, 0);
    witch.mesh.rotation.y = 0;
    player.revealAt(level.hidingSpot.exitPoint);
    witch.mesh.computeWorldMatrix(true);
    player.mesh.computeWorldMatrix(true);
    expect(isDetected(witch.canSee(player.mesh), player.isHidden)).toBe(true);
    player.hideAt(level.hidingSpot.position);
    player.mesh.computeWorldMatrix(true);
    expect(isDetected(witch.canSee(player.mesh), player.isHidden)).toBe(false);
  });

  it("5 ciclos de reset não criam meshes novas", () => {
    const { scene, level, player, witch } = setup();
    const before = scene.meshes.length;
    for (let i = 0; i < 5; i++) {
      player.hideAt(level.hidingSpot.position);
      level.hidingSpot.enter();
      level.door.reset();
      level.hidingSpot.reset();
      player.reset(level.spawn);
      witch.reset();
    }
    expect(scene.meshes.length).toBe(before);
  });
});
