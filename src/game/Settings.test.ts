import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, loadSettings, sanitizeSettings, saveSettings } from "./Settings";

describe("Settings", () => {
  it("limita valores fora da faixa e ignora lixo", () => {
    expect(sanitizeSettings({ volume: 5, sensitivity: -1 })).toEqual({ volume: 1, sensitivity: 0.4 });
    expect(sanitizeSettings({ volume: "alto" })).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("grava e le do armazenamento; falhas caem no padrao", () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    saveSettings(store, { volume: 0.3, sensitivity: 1.5 });
    expect(loadSettings(store)).toEqual({ volume: 0.3, sensitivity: 1.5 });
    const broken = { getItem: () => "{nao-json", setItem: () => { throw new Error("cheio"); } };
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
    expect(() => saveSettings(broken, DEFAULT_SETTINGS)).not.toThrow();
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
  });
});
