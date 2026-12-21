import type { Scene } from "@babylonjs/core/scene";
import { Scene as BabylonScene } from "@babylonjs/core/scene";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { GlowLayer } from "@babylonjs/core/Layers/glowLayer";
import "@babylonjs/core/Layers/effectLayerSceneComponent";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { color, PALETTE } from "./Palette";

export function applyAtmosphere(scene: Scene, touch: boolean): void {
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
  moon.intensity = 0.6;
  moon.diffuse = color(PALETTE.moon);
  moon.specular = color("#000000");

  const config = scene.imageProcessingConfiguration;
  config.toneMappingEnabled = true;
  config.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  config.exposure = 1.5;
  config.contrast = 1.25;

  const glow = new GlowLayer("glow", scene, { mainTextureFixedSize: touch ? 128 : 256, blurKernelSize: touch ? 16 : 32 });
  glow.intensity = 0.8;
}
