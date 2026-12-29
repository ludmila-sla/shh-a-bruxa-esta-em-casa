import { describe, expect, it } from "vitest";
import { EXIT_SECONDS, exitFrame } from "./ExitScene";

describe("cena de saída (TEST-049)", () => {
  it("o personagem sai da porta, desce a escada e chega ao portão", () => {
    const start = exitFrame(0);
    const end = exitFrame(EXIT_SECONDS);
    expect(start.actor.z).toBeLessThan(28);
    expect(start.actor.y).toBeCloseTo(0.45);
    expect(end.actor.z).toBeCloseTo(39);
    expect(end.actor.y).toBeCloseTo(0);
    expect(exitFrame(EXIT_SECONDS / 2).walking).toBe(true);
    expect(end.walking).toBe(false);
  });

  it("a porta abre antes de o personagem começar a andar", () => {
    expect(exitFrame(0).door).toBe(0);
    expect(exitFrame(0).walking).toBe(false);
    expect(exitFrame(1.2).door).toBeGreaterThan(1);
    expect(exitFrame(1.5).walking).toBe(true);
  });

  it("começa no preto perto da porta e termina aberta mostrando a fachada", () => {
    expect(exitFrame(0).fade).toBe(1);
    expect(exitFrame(EXIT_SECONDS).fade).toBe(0);
    expect(exitFrame(EXIT_SECONDS).eye.z).toBeGreaterThan(exitFrame(0).eye.z + 20);
    expect(exitFrame(EXIT_SECONDS).target.y).toBeGreaterThan(exitFrame(0).target.y);
  });
});
