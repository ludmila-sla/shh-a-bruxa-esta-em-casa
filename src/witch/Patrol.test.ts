import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { buildGreyboxLevel } from "../world/Level";
import { NoiseSystem } from "../world/NoiseSystem";
import { Witch } from "./Witch";

describe("patrulha da bruxa no greybox", () => {
  it("completa 2 ciclos sem travar em paredes", () => {
    const scene = new Scene(new NullEngine());
    new FreeCamera("test-camera", Vector3.Zero(), scene);
    const level = buildGreyboxLevel(scene);
    const witch = new Witch(scene, level.witchWaypoints);
    const noise = new NoiseSystem();
    const audio = { play: () => {} };
    const total = level.witchWaypoints.length;
    let advances = 0;
    let last = witch.ai.targetIndex;
    let time = 0;
    for (let i = 0; i < 20000 && advances < total * 2; i++) {
      time += 0.05;
      level.door.autoOpenFor(witch.mesh.position, noise, audio, "witch", time);
      witch.update(0.05);
      scene.render();
      if (witch.ai.targetIndex !== last) {
        advances++;
        last = witch.ai.targetIndex;
      }
    }
    expect(advances).toBe(total * 2);
    expect(time).toBeLessThan(500);
  });
});
