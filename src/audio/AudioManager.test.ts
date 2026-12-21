import { describe, expect, it, vi } from "vitest";
import { AudioManager } from "./AudioManager";

function fakeContext() {
  const param = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
  const node = { connect: (n: unknown) => n, start: vi.fn(), stop: vi.fn(), frequency: param, gain: param, type: "sine" };
  return {
    state: "suspended",
    currentTime: 0,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    createOscillator: vi.fn(() => node),
    createGain: vi.fn(() => node),
  };
}

describe("AudioManager", () => {
  it("não cria contexto nem toca antes do gesto do usuário", () => {
    const create = vi.fn();
    const audio = new AudioManager(create);
    audio.play("doorRusty");
    expect(create).not.toHaveBeenCalled();
    expect(audio.isUnlocked).toBe(false);
  });

  it("cria o contexto no primeiro gesto e então toca", () => {
    const context = fakeContext();
    const audio = new AudioManager(() => context as unknown as AudioContext);
    const handlers = new Map<string, () => void>();
    audio.attachUnlock({
      addEventListener: (type: string, h: () => void) => void handlers.set(type, h),
      removeEventListener: (type: string) => void handlers.delete(type),
    });
    handlers.get("keydown")!();
    expect(audio.isUnlocked).toBe(true);
    expect(context.resume).toHaveBeenCalled();
    expect(handlers.size).toBe(0);
    audio.play("doorRusty");
    expect(context.createOscillator).toHaveBeenCalledTimes(1);
  });
});
