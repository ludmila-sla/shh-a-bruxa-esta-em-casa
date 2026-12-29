import type { Scene } from "@babylonjs/core/scene";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { color } from "../art/Palette";
import { buildEnvironment } from "../art/Environment";
import type { AssetLibrary } from "../assets/AssetLoader";
import { PropLibrary } from "../assets/PropLibrary";
import { buildGrid, type MansionGrid } from "../world/mansion/Grid";
import { buildMansionShell, type MansionShell } from "../world/mansion/MansionBuilder";
import { furnishMansion, type Furnishing, type LampPoint } from "../world/mansion/Furnishing";
import type { Interior } from "../world/mansion/Interior";
import { FLOOR_HEIGHT, MAIN_DOOR_ID } from "../world/mansion/Layout";
import { visibleFloors } from "../world/mansion/Visibility";
import type { NoiseSource } from "./Config";

const LIGHT_COUNT = 1;
const LIGHT_RANGE = 7;
const LAMP_INTENSITY = 0.45;
const LIGHT_FOLLOW = 5;
const WRONG_FLOOR_PENALTY = 12;

/** Onde e com que força o lampião ilumina. */
export interface LanternLight {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly range: number;
  readonly intensity: number;
}

export interface World {
  readonly grid: MansionGrid;
  readonly shell: MansionShell;
  readonly furnishing: Furnishing;
  readonly props: PropLibrary | null;
  readonly missingModels: readonly string[];
  updateLights(focus: { x: number; y: number; z: number }, dt: number): void;
  setLantern(lantern: LanternLight | null): void;
}

export function lampScore(lamp: LampPoint, focus: { x: number; y: number; z: number }): number {
  const wrong = Math.abs(lamp.y - focus.y) > FLOOR_HEIGHT * 0.6 ? WRONG_FLOOR_PENALTY : 0;
  return Math.hypot(lamp.x - focus.x, lamp.z - focus.z) + wrong;
}

export function nearestLamps(lamps: readonly LampPoint[], focus: { x: number; y: number; z: number }, count: number): LampPoint[] {
  return [...lamps].sort((a, b) => lampScore(a, focus) - lampScore(b, focus)).slice(0, count);
}

export function buildWorld(scene: Scene, assets: AssetLibrary | null, interior: Interior | null = null): World {
  const props = assets ? new PropLibrary(scene, assets) : null;
  const grid = buildGrid();
  const noiseFor = (opening: { id?: string }, floor: number): NoiseSource =>
    opening.id === MAIN_DOOR_ID || floor === 2 ? "doorRusty" : "doorQuiet";
  const shell = buildMansionShell(scene, grid, noiseFor);
  if (interior) shell.hideInterior();
  const furnishing = furnishMansion(scene);
  buildEnvironment(scene, props);
  const missingModels = props ? [...props.missing] : [];

  const lights: PointLight[] = [];
  for (let i = 0; i < LIGHT_COUNT; i++) {
    const light = new PointLight(`lamp-light-${i}`, new Vector3(12, 2, 9), scene);
    light.diffuse = color("#ffb86a");
    light.specular = color("#000000");
    light.intensity = LAMP_INTENSITY;
    light.range = LIGHT_RANGE;
    lights.push(light);
  }

  const lanternLight = new PointLight("lantern-light", new Vector3(12, 2, 9), scene);
  lanternLight.diffuse = color("#ffc477");
  lanternLight.specular = color("#000000");
  lanternLight.setEnabled(false);

  const setLantern = (lantern: LanternLight | null): void => {
    lanternLight.setEnabled(lantern !== null);
    if (!lantern) return;
    lanternLight.position.set(lantern.x, lantern.y, lantern.z);
    lanternLight.range = lantern.range;
    lanternLight.intensity = lantern.intensity;
  };

  const updateLights = (focus: { x: number; y: number; z: number }, dt: number): void => {
    interior?.show(visibleFloors(focus));
    const chosen = nearestLamps(furnishing.lamps, focus, LIGHT_COUNT);
    const k = Math.min(1, dt * LIGHT_FOLLOW);
    lights.forEach((light, i) => {
      const lamp = chosen[i];
      if (!lamp) {
        light.setEnabled(false);
        return;
      }
      light.setEnabled(true);
      light.position.x += (lamp.x - light.position.x) * k;
      light.position.y += (lamp.y - light.position.y) * k;
      light.position.z += (lamp.z - light.position.z) * k;
    });
  };

  return { grid, shell, furnishing, props, missingModels, updateLights, setLantern };
}
