import { describe, expect, it } from "vitest";
import { Door } from "./Door";
import { NoiseSystem } from "./NoiseSystem";

const origin = { x: 0, y: 0, z: 0 };
const clearance = { x: 0.475, z: 1.4 };
const audio = { play: () => {} };

function openDoor() {
  const door = new Door(origin, "doorRusty", () => {}, clearance);
  const noise = new NoiseSystem();
  door.toggle(noise, audio, "player", 0);
  return { door, noise };
}

describe("fechar a porta com ator no vão (REV-006)", () => {
  it("recusa fechar e não gera ruído", () => {
    const { door, noise } = openDoor();
    const before = noise.recent(0).length;
    expect(door.tryToggle(noise, audio, "player", 1, [{ x: 0, y: 0, z: 0 }])).toBeNull();
    expect(door.isOpen).toBe(true);
    expect(noise.recent(1).length).toBe(before);
  });

  it("fecha quando o ator está fora do vão", () => {
    const { door, noise } = openDoor();
    expect(door.tryToggle(noise, audio, "player", 1, [{ x: -1.5, y: 0, z: 0 }])).not.toBeNull();
    expect(door.isOpen).toBe(false);
  });

  it("abrir nunca é bloqueado", () => {
    const door = new Door(origin, "doorRusty", () => {}, clearance);
    expect(door.tryToggle(new NoiseSystem(), audio, "player", 0, [origin])).not.toBeNull();
    expect(door.isOpen).toBe(true);
  });
});

describe("bruxa abre a porta (REV-007)", () => {
  it("abre a porta fechada ao chegar perto", () => {
    const door = new Door(origin, "doorRusty", () => {}, clearance);
    const noise = new NoiseSystem();
    expect(door.autoOpenFor({ x: -1, y: 0, z: 0 }, noise, audio, "witch", 0)).not.toBeNull();
    expect(door.isOpen).toBe(true);
  });

  it("ignora porta aberta ou bruxa longe", () => {
    const { door, noise } = openDoor();
    expect(door.autoOpenFor({ x: -1, y: 0, z: 0 }, noise, audio, "witch", 1)).toBeNull();
    door.toggle(noise, audio, "player", 2);
    expect(door.autoOpenFor({ x: -5, y: 0, z: 0 }, noise, audio, "witch", 3)).toBeNull();
  });

  it("jogador fecha com a bruxa a menos de 1.5 m: ela reabre no mesmo quadro (dois ruídos)", () => {
    const { door, noise } = openDoor();
    const witch = { x: -1, y: 0, z: 0 };
    door.tryToggle(noise, audio, "player", 5, [{ x: -1.2, y: 0, z: 0 }, witch]);
    door.autoOpenFor(witch, noise, audio, "witch", 5);
    expect(door.isOpen).toBe(true);
    expect(noise.recent(5).filter((e) => e.time === 5)).toHaveLength(2);
  });
});
