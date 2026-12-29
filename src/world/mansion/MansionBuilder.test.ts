import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildGrid } from "./Grid";
import { buildMansionShell } from "./MansionBuilder";

const context: object = new Proxy({}, { get: () => () => context, set: () => true });

describe("casca da mansão", () => {
  beforeAll(() => {
    vi.stubGlobal(
      "OffscreenCanvas",
      class {
        constructor(
          public width: number,
          public height: number,
        ) {}
        getContext(): object {
          return context;
        }
      },
    );
  });
  afterAll(() => vi.unstubAllGlobals());

  it("REV-020: nenhum material fica congelado, para receber o lampião ligado depois", () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);
    buildMansionShell(scene, buildGrid(), () => "doorQuiet");
    expect(scene.materials.length).toBeGreaterThan(0);
    expect(scene.materials.filter((m) => m.isFrozen).map((m) => m.name)).toEqual([]);
    scene.dispose();
    engine.dispose();
  });
});
