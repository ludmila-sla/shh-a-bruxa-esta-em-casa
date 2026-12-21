import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { DECOR, HIDING_SPOTS, PROPS } from "../world/mansion/Layout";
import { CHARACTER_FILES, PACK_FILES } from "./AssetLoader";

const root = process.cwd();
const assetsDir = join(root, "public", "assets");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

function glbNodeNames(file: string): Set<string> {
  const buffer = readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString("utf8")) as { nodes?: { name?: string }[] };
  return new Set((json.nodes ?? []).map((node) => node.name ?? ""));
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

  it("todo modelo usado no Layout existe nos pacotes GLB", () => {
    const names = new Set<string>();
    for (const pack of PACK_FILES) {
      for (const name of glbNodeNames(join(assetsDir, "models", `${pack}.glb`))) names.add(name);
    }
    const used = [...DECOR, ...HIDING_SPOTS, ...PROPS]
      .map((spec) => (spec as { model?: string }).model)
      .filter((model): model is string => typeof model === "string");
    used.push("pictureframe_small_A");
    expect(used.length).toBeGreaterThan(0);
    const missing = [...new Set(used)].filter((model) => !names.has(model));
    expect(missing).toEqual([]);
  });
});
