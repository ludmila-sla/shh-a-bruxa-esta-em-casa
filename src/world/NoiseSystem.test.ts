import { describe, expect, it } from "vitest";
import { Config } from "../core/Config";
import { NoiseSystem } from "./NoiseSystem";
import { Door } from "./Door";

const origin = { x: 0, y: 0, z: 0 };

describe("NoiseSystem", () => {
  it("registra posição, intensidade, origem e instante vindos da Config", () => {
    const noise = new NoiseSystem();
    const event = noise.record({ x: 1, y: 0, z: 2 }, "doorRusty", "player", 3);
    expect(event).toMatchObject({ position: { x: 1, z: 2 }, origin: "player", time: 3, level: "high" });
    expect(event.intensity).toBe(Config.noise.intensity.high);
    expect(event.radius).toBe(Config.noise.radius.high);
  });

  it("expira eventos após o tempo de vida", () => {
    const noise = new NoiseSystem();
    noise.record(origin, "doorRusty", "player", 0);
    expect(noise.recent(Config.noise.lifetimeSeconds)).toHaveLength(1);
    expect(noise.recent(Config.noise.lifetimeSeconds + 0.1)).toHaveLength(0);
  });

  it("consulta por raio: ouve dentro, não ouve fora", () => {
    const noise = new NoiseSystem();
    noise.record(origin, "doorRusty", "player", 0);
    const radius = Config.noise.radius.high;
    expect(noise.audibleAt({ x: radius - 0.1, y: 0, z: 0 }, 1)).toHaveLength(1);
    expect(noise.audibleAt({ x: radius + 0.1, y: 0, z: 0 }, 1)).toHaveLength(0);
  });

  it("ignora ruído abaixo do limiar de investigação", () => {
    const noise = new NoiseSystem();
    noise.record(origin, "crouchWalk", "player", 0);
    expect(noise.audibleAt(origin, 0)).toHaveLength(0);
  });

  it("lista os mais recentes primeiro e respeita o limite", () => {
    const noise = new NoiseSystem();
    noise.record(origin, "doorRusty", "a", 1);
    noise.record(origin, "doorRusty", "b", 2);
    noise.record(origin, "doorRusty", "c", 3);
    expect(noise.recent(4, 2).map((e) => e.origin)).toEqual(["c", "b"]);
  });
});

describe("Door", () => {
  const audio = () => {
    const played: string[] = [];
    return { played, play: (s: string) => void played.push(s) };
  };

  it("alterna abrir/fechar, toca o som e gera um ruído por interação", () => {
    const noise = new NoiseSystem();
    const sounds = audio();
    const states: boolean[] = [];
    const door = new Door(origin, "doorRusty", (open) => states.push(open));
    door.toggle(noise, sounds, "player", 1);
    door.toggle(noise, sounds, "player", 2);
    expect(states).toEqual([true, false]);
    expect(sounds.played).toEqual(["doorRusty", "doorRusty"]);
    expect(noise.recent(2)).toHaveLength(2);
  });

  it("só permite interagir dentro da distância", () => {
    const door = new Door(origin, "doorRusty", () => {});
    expect(door.canInteract({ x: Config.player.interactDistance - 0.1, y: 0, z: 0 })).toBe(true);
    expect(door.canInteract({ x: Config.player.interactDistance + 0.1, y: 0, z: 0 })).toBe(false);
  });

  it("aplica penalidade por andar de diferença no alcance do ruído", () => {
    const noise = new NoiseSystem();
    noise.record(origin, "doorRusty", "player", 0);
    const radius = Config.noise.radius.high;
    const penalty = Config.stealth.floorNoisePenalty;
    expect(noise.audibleAt({ x: radius - penalty - 0.1, y: 3.4, z: 0 }, 1)).toHaveLength(1);
    expect(noise.audibleAt({ x: radius - penalty + 0.1, y: 3.4, z: 0 }, 1)).toHaveLength(0);
    expect(noise.audibleAt({ x: radius - penalty + 0.1, y: 0, z: 0 }, 1)).toHaveLength(1);
  });
});
