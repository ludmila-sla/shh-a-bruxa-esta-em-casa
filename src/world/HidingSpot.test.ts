import { describe, expect, it } from "vitest";
import { HidingSpot } from "./HidingSpot";
import { GameState, isDetected, RESTART_LOCKOUT_SECONDS } from "../core/GameState";
import { Door } from "./Door";
import { NoiseSystem } from "./NoiseSystem";
import { WitchAI } from "../witch/WitchAI";

const spot = () => new HidingSpot({ x: 0, y: 0, z: 0 }, { x: 0, z: 1 });

describe("HidingSpot", () => {
  it("interage só dentro da distância", () => {
    expect(spot().canInteract({ x: 0, y: 0, z: 1 })).toBe(true);
    expect(spot().canInteract({ x: 0, y: 0, z: 3 })).toBe(false);
  });
  it("entra, recusa segunda entrada e sai pelo ponto de saída explícito", () => {
    const s = spot();
    expect(s.enter()).toBe(true);
    expect(s.enter()).toBe(false);
    expect(s.exit()).toEqual({ x: 0, z: 1 });
    expect(s.exit()).toBeNull();
  });
  it("reset libera o esconderijo", () => {
    const s = spot();
    s.enter();
    s.reset();
    expect(s.isOccupied).toBe(false);
  });
});

describe("TEST-010: detecção ignora jogador escondido", () => {
  it("escondido nunca é detectado", () => {
    expect(isDetected(true, true)).toBe(false);
  });
  it("visível e visto é detectado; não visto não", () => {
    expect(isDetected(true, false)).toBe(true);
    expect(isDetected(false, false)).toBe(false);
  });
});

describe("GameState", () => {
  it("captura, respeita atraso e reinicia", () => {
    const g = new GameState();
    expect(g.status).toBe("JOGANDO");
    expect(g.canRestart(0)).toBe(false);
    g.capture(1);
    expect(g.status).toBe("CAPTURADO");
    expect(g.canRestart(1 + RESTART_LOCKOUT_SECONDS - 0.01)).toBe(false);
    expect(g.canRestart(1 + RESTART_LOCKOUT_SECONDS)).toBe(true);
    g.restart();
    expect(g.status).toBe("JOGANDO");
  });
  it("capturar de novo não renova o instante", () => {
    const g = new GameState();
    g.capture(1);
    g.capture(5);
    expect(g.canRestart(1.7)).toBe(true);
  });
});

describe("reset de estado (STEP-008)", () => {
  it("porta aberta volta a fechada e notifica; fechada não notifica", () => {
    const calls: boolean[] = [];
    const door = new Door({ x: 0, y: 0, z: 0 }, "doorRusty", (o) => calls.push(o));
    door.reset();
    expect(calls).toEqual([]);
    door.toggle(new NoiseSystem(), { play: () => {} }, "player", 0);
    door.reset();
    expect(door.isOpen).toBe(false);
    expect(calls).toEqual([true, false]);
  });
  it("patrulha volta ao primeiro waypoint", () => {
    const ai = new WitchAI([{ x: 0, z: 0 }, { x: 10, z: 0 }]);
    ai.update({ x: 0, z: 0 }, 0.1);
    expect(ai.isWaiting).toBe(true);
    ai.reset();
    expect(ai.targetIndex).toBe(0);
    expect(ai.isWaiting).toBe(false);
  });
});
