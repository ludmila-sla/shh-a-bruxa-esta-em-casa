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

interface Gltf {
  nodes?: { name?: string }[];
  skins?: unknown[];
  animations?: { name?: string }[];
  meshes?: { primitives: { indices: number }[] }[];
  accessors?: { count: number }[];
}

const MAX_CHARACTER_BYTES = 4 * 1024 * 1024;
const MAX_CHARACTER_TRIANGLES = 8000;
const USED_CLIPS = ["Idle", "Walking_A", "Running_A", "Walking_C", "Crouch_Idle", "Death_A", "Cheer", "Spellcasting", "Interact"];

function glbJson(file: string): Gltf {
  const buffer = readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString("utf8")) as Gltf;
}

function glbNodeNames(file: string): Set<string> {
  return new Set((glbJson(file).nodes ?? []).map((node) => node.name ?? ""));
}

describe("assets", () => {
  it("todo arquivo em public/assets consta em ASSETS.md", () => {
    const registry = readFileSync(join(root, "ASSETS.md"), "utf8");
    const missing = files(assetsDir)
      .map((file) => relative(join(root, "public"), file).replaceAll("\\", "/"))
      .filter((path) => !registry.includes(path));
    expect(missing).toEqual([]);
  });

  it("registra a licença e inclui todos os modelos carregados", () => {
    const registry = readFileSync(join(root, "ASSETS.md"), "utf8");
    expect(registry).toContain("CC0");
    for (const name of [...CHARACTER_FILES, ...PACK_FILES]) {
      expect(statSync(join(assetsDir, "models", `${name}.glb`)).size).toBeGreaterThan(0);
    }
  });

  it.each(CHARACTER_FILES)("o personagem %s tem esqueleto, os clipes usados e até 4 MB", (name) => {
    const file = join(assetsDir, "models", `${name}.glb`);
    const gltf = glbJson(file);
    expect(gltf.skins?.length).toBeGreaterThan(0);
    expect((gltf.animations ?? []).map((animation) => animation.name)).toEqual(expect.arrayContaining(USED_CLIPS));
    expect(statSync(file).size).toBeLessThanOrEqual(MAX_CHARACTER_BYTES);
  });

  it.each(CHARACTER_FILES)("o personagem %s cabe no orçamento de triângulos do celular", (name) => {
    const gltf = glbJson(join(assetsDir, "models", `${name}.glb`));
    const triangles = (gltf.meshes ?? [])
      .flatMap((mesh) => mesh.primitives)
      .reduce((total, primitive) => total + gltf.accessors![primitive.indices]!.count / 3, 0);
    expect(triangles).toBeLessThanOrEqual(MAX_CHARACTER_TRIANGLES);
  });

  it.each(["lua", "bruxa"])("o personagem %s leva o chapéu", (name) => {
    expect(glbNodeNames(join(assetsDir, "models", `${name}.glb`))).toContain("Hat");
  });

  it("publica junto do jogo o crédito dos modelos dos personagens", () => {
    const credit = readFileSync(join(assetsDir, "licenses", "personagens.txt"), "utf8");
    expect(credit).toContain("meshy.ai");
    expect(credit).toContain("creativecommons.org/licenses/by/4.0");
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
