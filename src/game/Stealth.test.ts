import { describe, expect, it } from "vitest";
import { Config } from "../core/Config";
import { FootstepClock, footstepSource, visionScale } from "./Stealth";

const still = { moving: false, crouching: false, running: false };

describe("furtividade", () => {
  it("agachar reduz e correr aumenta a visao da bruxa", () => {
    expect(visionScale({ crouching: true, running: false })).toBe(Config.stealth.crouchVisionScale);
    expect(visionScale({ crouching: false, running: true })).toBe(Config.stealth.runVisionScale);
    expect(visionScale({ crouching: false, running: false })).toBe(1);
  });

  it("fonte do passo segue a tabela de ruido", () => {
    expect(footstepSource(still)).toBeNull();
    expect(footstepSource({ ...still, moving: true })).toBe("walk");
    expect(footstepSource({ ...still, moving: true, crouching: true })).toBe("crouchWalk");
    expect(footstepSource({ ...still, moving: true, running: true })).toBe("run");
  });

  it("relogio emite passos no intervalo e zera ao parar", () => {
    const clock = new FootstepClock();
    const walk = { ...still, moving: true };
    expect(clock.tick(walk, 0.3)).toBeNull();
    expect(clock.tick(walk, 0.3)).toBe("walk");
    expect(clock.tick(walk, 0.3)).toBeNull();
    clock.tick(still, 0.1);
    expect(clock.tick(walk, 0.3)).toBeNull();
  });
});

describe("passos abafados", () => {
  it("abafar baixa um nivel de ruido", async () => {
    const { muffle } = await import("./Stealth");
    expect(muffle("run")).toBe("walk");
    expect(muffle("walk")).toBe("crouchWalk");
    expect(muffle("crouchWalk")).toBe("crouchWalk");
  });
});
