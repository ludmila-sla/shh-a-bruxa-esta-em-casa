import { describe, expect, it } from "vitest";
import { Config } from "./Config";
import { isInGrace } from "./GameState";

describe("isInGrace", () => {
  it("protege o jogador durante a carência inicial", () => {
    expect(isInGrace(0, Config.witch.spawnGraceSeconds)).toBe(true);
    expect(isInGrace(Config.witch.spawnGraceSeconds - 0.01, Config.witch.spawnGraceSeconds)).toBe(true);
  });

  it("encerra a carência no instante limite", () => {
    expect(isInGrace(Config.witch.spawnGraceSeconds, Config.witch.spawnGraceSeconds)).toBe(false);
  });
});
