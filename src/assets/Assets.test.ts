import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { MANSION } from "../world/mansion/MansionData";
import { CHARACTER_FILES, PACK_FILES } from "./AssetLoader";

const root = process.cwd();
const assetsDir = join(root, "public", "assets");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

describe("assets", () => {
  it("todo arquivo em public/assets consta em ASSETS.md", () => {
    const registry = readFileSync(join(root, "ASSETS.md"), "utf8");
    const missing = files(assetsDir)
      .map((file) => relative(join(root, "public"), file).replaceAll("\\", "/"))
      .filter((path) => !registry.includes(path));
    expect(missing).toEqual([]);
  });

  it("todo arquivo registrado declara licença CC0", () => {
    const registry = readFileSync(join(root, "ASSETS.md"), "utf8");
    expect(registry).toContain("CC0");
    for (const name of [...CHARACTER_FILES, ...PACK_FILES]) {
      expect(statSync(join(assetsDir, "models", `${name}.glb`)).size).toBeGreaterThan(0);
    }
  });

  it("os cômodos da mansão têm todos os modelos, texturas e materiais", () => {
    const folder = join(assetsDir, "mansao");
    for (const [name, floor] of Object.entries(MANSION.andares)) {
      expect(statSync(join(folder, `${name}.glb`)).size, `${name} ${floor.floor}`).toBeGreaterThan(0);
    }
    for (const material of Object.values(MANSION.materiais)) {
      if (!material.tex) continue;
      expect(statSync(join(folder, "tex", `${material.tex}_cor.webp`)).size).toBeGreaterThan(0);
      expect(statSync(join(folder, "tex", `${material.tex}_normal.webp`)).size).toBeGreaterThan(0);
    }
  });
});
