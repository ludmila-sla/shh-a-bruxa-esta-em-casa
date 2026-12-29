import { describe, expect, it } from "vitest";
import { APPEARANCES } from "../art/Appearance";
import { bumped, keyHint, perceives, startles, stepNoise, witnessed, type Glimpse } from "./Senses";
import { muffle } from "./Stealth";
import { traitsFor } from "./Traits";

const glimpse = (over: Partial<Omit<Glimpse, "inView" | "clear">> & { view?: boolean; open?: boolean } = {}): Glimpse => ({
  hidden: over.hidden ?? false,
  lit: over.lit ?? false,
  distance: over.distance ?? 8,
  sameFloor: over.sameFloor ?? true,
  inView: () => over.view ?? true,
  clear: () => over.open ?? true,
});

describe("perceives", () => {
  const base = traitsFor("escudeiro");

  it("TEST-052: aceso é visto de longe e apagado só de perto", () => {
    expect(perceives(glimpse({ lit: true }), base)).toBe(true);
    expect(perceives(glimpse({ lit: false }), base)).toBe(false);
    expect(perceives(glimpse({ lit: false, distance: 2.4 }), base)).toBe(true);
    expect(perceives(glimpse({ lit: false, distance: 2.4, open: false }), base)).toBe(false);
    expect(perceives(glimpse({ lit: true, view: false }), base)).toBe(false);
  });

  it("TEST-052: escondido nunca é percebido, nem a Lua", () => {
    expect(perceives(glimpse({ hidden: true, lit: true, distance: 0.5 }), traitsFor("lua"))).toBe(false);
  });

  it("TEST-052: a Lua é sentida através da parede no mesmo andar", () => {
    expect(perceives(glimpse({ distance: 4.5, open: false }), traitsFor("lua"))).toBe(true);
    expect(perceives(glimpse({ distance: 4.5, sameFloor: false }), traitsFor("lua"))).toBe(false);
  });

  it("TEST-052: o Sombra precisa de a bruxa muito perto", () => {
    expect(perceives(glimpse({ distance: 2 }), traitsFor("sombra"))).toBe(false);
    expect(perceives(glimpse({ distance: 1.3 }), traitsFor("sombra"))).toBe(true);
  });

  it("REV-018: apagar o lampião nunca revela mais do que deixá-lo aceso", () => {
    for (const { id } of APPEARANCES) {
      for (const distance of [0.5, 1.2, 2, 2.4, 3, 5]) {
        const behind = { distance, open: true, inView: () => false };
        const dark = perceives({ ...glimpse(behind), lit: false, inView: behind.inView }, traitsFor(id));
        const lit = perceives({ ...glimpse(behind), lit: true, inView: behind.inView }, traitsFor(id));
        expect(!dark || lit, `${id} a ${distance} m`).toBe(true);
      }
    }
  });

  it("REV-019: sentir através da parede não conta como ver entrar no esconderijo", () => {
    expect(witnessed(glimpse({ distance: 4.5, open: false }), traitsFor("lua"))).toBe(false);
    expect(witnessed(glimpse({ distance: 1, open: false }), traitsFor("lua"))).toBe(false);
    expect(witnessed(glimpse({ distance: 2 }), traitsFor("lua"))).toBe(true);
    expect(witnessed(glimpse({ distance: 8, lit: true }), traitsFor("lua"))).toBe(true);
    expect(witnessed(glimpse({ distance: 8, lit: true }), traitsFor("raposa"))).toBe(false);
  });

  it("TEST-054: com dois jogadores, só o aceso é percebido à mesma distância", () => {
    const seen = [glimpse({ lit: false }), glimpse({ lit: true })].map((g) => perceives(g, base));
    expect(seen).toEqual([false, true]);
  });
});

describe("atributos", () => {
  it("TEST-053: cada personagem tem a sua diferença", () => {
    expect(APPEARANCES.map((a) => a.id)).toEqual(["sombra", "raposa", "escudeiro", "urso", "lua"]);
    expect(traitsFor("raposa").speed).toBeGreaterThan(1);
    expect(traitsFor("raposa").hideSight).toBeLessThan(traitsFor("urso").hideSight);
    expect(traitsFor("urso").light.lanternRange).toBeGreaterThan(traitsFor("lua").light.lanternRange);
    expect(traitsFor("urso").light.ambientDark).toBeGreaterThan(traitsFor("lua").light.ambientDark);
    expect(traitsFor("sombra").light.lanternRange).toBeLessThan(traitsFor("lua").light.lanternRange);
    expect(traitsFor("escudeiro").easilyScared).toBe(true);
    expect(traitsFor("escudeiro").quiet).toBe(false);
  });

  it("TEST-053: passos do Sombra abafados e do Urso mais altos", () => {
    expect(stepNoise("walk", traitsFor("sombra"), muffle)).toBe("crouchWalk");
    expect(stepNoise("walk", traitsFor("urso"), muffle)).toBe("run");
    expect(stepNoise("walk", traitsFor("lua"), muffle)).toBe("walk");
  });

  it("TEST-053: esbarrão, susto por queda e dica da chave", () => {
    expect(bumped(0.1, 0.01)).toBe(true);
    expect(bumped(0.1, 0.09)).toBe(false);
    expect(bumped(0, 0)).toBe(false);
    expect(startles({ x: 0, y: 0, z: 0 }, { x: 5, y: 0, z: 0 })).toBe(true);
    expect(startles({ x: 0, y: 0, z: 0 }, { x: 5, y: 3.4, z: 0 })).toBe(false);
    expect(startles({ x: 0, y: 0, z: 0 }, { x: 20, y: 0, z: 0 })).toBe(false);
    expect(keyHint(-1)).toBe("Lua sente a chave no porão");
  });
});
