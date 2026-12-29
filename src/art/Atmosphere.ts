import type { Scene } from "@babylonjs/core/scene";
import { Scene as BabylonScene } from "@babylonjs/core/scene";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import "@babylonjs/core/Layers/effectLayerSceneComponent";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import type { LightProfile } from "../game/Traits";
import { color, PALETTE } from "./Palette";

const OUTDOOR = { fog: 0.022, ambient: 0.85, moon: 0.3, exposure: 1.5, fill: 1 } as const;
const BLEND = 6;

export interface Atmosphere {
  /** `null` devolve a luz clara do menu e do lado de fora. */
  set(light: LightProfile | null, lit: boolean, dt: number): void;
}

export function applyAtmosphere(scene: Scene, touch: boolean): Atmosphere {
  const fog = color(PALETTE.fog);
  scene.clearColor = new Color4(fog.r, fog.g, fog.b, 1);
  scene.fogMode = BabylonScene.FOGMODE_EXP2;
  scene.fogColor = fog;
  scene.fogDensity = 0.022;

  const ambient = new HemisphericLight("ambient", new Vector3(0.2, 1, 0.1), scene);
  ambient.intensity = 0.85;
  ambient.diffuse = color("#8a96d0");
  ambient.groundColor = color("#3a2040");
  ambient.specular = color("#000000");

  const moon = new DirectionalLight("moon", new Vector3(0.7, -1, 0.3), scene);
  moon.intensity = 0.3;
  moon.diffuse = color(PALETTE.moon);
  moon.specular = color("#000000");

  const config = scene.imageProcessingConfiguration;
  config.toneMappingEnabled = true;
  config.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  config.exposure = 1.5;
  config.contrast = 1.25;

  const glow = new GlowLayer("glow", scene, { mainTextureFixedSize: touch ? 128 : 256, blurKernelSize: touch ? 16 : 32 });
  glow.intensity = 0.8;

  return {
    set(light, lit, dt) {
      const target = light
        ? {
            fog: lit ? light.fogLit : light.fogDark,
            ambient: lit ? light.ambientLit : light.ambientDark,
            moon: 0.05,
            exposure: 1.25,
            fill: lit ? light.ambientLit : light.ambientDark,
          }
        : OUTDOOR;
      const k = Math.min(1, dt * BLEND);
      const toward = (from: number, to: number): number => from + (to - from) * k;
      scene.fogDensity = toward(scene.fogDensity, target.fog);
      ambient.intensity = toward(ambient.intensity, target.ambient);
      moon.intensity = toward(moon.intensity, target.moon);
      config.exposure = toward(config.exposure, target.exposure);
      const fill = toward(scene.ambientColor.r, target.fill);
      scene.ambientColor.set(fill, fill, fill);
    },
  };
}
