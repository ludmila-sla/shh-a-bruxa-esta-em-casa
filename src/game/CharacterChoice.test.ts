import { describe, expect, it } from "vitest";
import { APPEARANCES, WITCH_APPEARANCE } from "../art/Appearance";
import { loadChoice, saveChoice, validChoice } from "./CharacterChoice";
import type { KeyValueStore } from "./Settings";

function memory(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

describe("catálogo de personagens (TEST-030)", () => {
  it("tem 5 personagens com id e nome únicos e índice aceito pelo protocolo", () => {
    expect(APPEARANCES).toHaveLength(5);
    expect(new Set(APPEARANCES.map((a) => a.id)).size).toBe(5);
    expect(new Set(APPEARANCES.map((a) => a.name)).size).toBe(5);
    expect(APPEARANCES.length - 1).toBeLessThanOrEqual(8);
  });

  it("cada aparência é distinta das demais e da bruxa", () => {
    const sig = (a: (typeof APPEARANCES)[number]): string => JSON.stringify([a.character, a.tint ?? null, a.accessories ?? null]);
    const sigs = APPEARANCES.map(sig);
    expect(new Set(sigs).size).toBe(5);
    expect(sigs).not.toContain(sig(WITCH_APPEARANCE));
  });

  it("todo personagem tem descrição", () => {
    for (const a of APPEARANCES) expect(a.blurb.length).toBeGreaterThan(5);
  });
});

describe("escolha lembrada (TEST-031)", () => {
  it("sem valor salvo não há escolha", () => {
    expect(loadChoice(memory())).toBeNull();
    expect(loadChoice(null)).toBeNull();
  });

  it("salva e lê o índice", () => {
    const store = memory();
    saveChoice(store, 3);
    expect(loadChoice(store)).toBe(3);
  });

  it("ignora valores inválidos ou corrompidos", () => {
    for (const raw of ["9", "-1", "1.5", "\"2\"", "abc", "null", "{}"]) {
      expect(loadChoice(memory({ "shhh.character.v1": raw }))).toBeNull();
    }
  });

  it("não salva índice inválido e não lança se o storage falha", () => {
    const store = memory();
    saveChoice(store, 7);
    expect(store.data).toEqual({});
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error("x");
      },
      setItem: () => {
        throw new Error("x");
      },
    };
    expect(() => saveChoice(broken, 1)).not.toThrow();
    expect(loadChoice(broken)).toBeNull();
  });

  it("validChoice rejeita fora de faixa e não inteiros", () => {
    expect(validChoice(0)).toBe(0);
    expect(validChoice(5)).toBeNull();
    expect(validChoice(NaN)).toBeNull();
    expect(validChoice("1")).toBeNull();
  });
});
