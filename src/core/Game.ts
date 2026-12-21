import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { applyAtmosphere } from "../art/Atmosphere";
import { applyAesthetics } from "../art/Decor";
import { buildEnvironment } from "../art/Environment";
import { buildPlayerModel, buildWitchModel } from "../art/Characters";
import type { InputManager } from "../input/InputManager";
import { Player, PLAYER_HEIGHT } from "../player/Player";
import { PlayerController } from "../player/PlayerController";
import { buildGreyboxLevel } from "../world/Level";
import { NoiseSystem } from "../world/NoiseSystem";
import { Witch, WITCH_HEIGHT } from "../witch/Witch";
import { AudioManager } from "../audio/AudioManager";
import { CaptureScreen, DebugHud } from "../ui/HUD";
import { TouchUI } from "../ui/TouchUI";
import { applyCameraDrag } from "../input/CameraDrag";
import { Config } from "./Config";
import { GameState, isDetected, isInGrace } from "./GameState";
import { hardwareScalingLevel, isPortrait } from "./Render";
import { CAMERA_MIN_RADIUS, resolveCameraRadius } from "../player/CameraRig";

const CAMERA_RADIUS = 3.5;
const MAX_FRAME_SECONDS = 0.1;

export class Game {
  private readonly engine: Engine;
  private readonly scene: Scene;
  private readonly controller: PlayerController;
  private readonly noise = new NoiseSystem();
  private readonly audio = new AudioManager();
  private elapsed = 0;
  private readonly witch: Witch;
  private readonly touch: boolean;
  private paused = false;

  constructor(canvas: HTMLCanvasElement, input: InputManager, touch = false) {
    this.touch = touch;
    this.engine = new Engine(canvas, !touch);
    this.engine.setHardwareScalingLevel(hardwareScalingLevel(window.devicePixelRatio, touch));
    this.scene = new Scene(this.engine);
    applyAtmosphere(this.scene, touch);

    const level = buildGreyboxLevel(this.scene);
    buildEnvironment(this.scene);
    applyAesthetics(this.scene);
    const player = new Player(this.scene, level.spawn);
    const playerModel = buildPlayerModel(this.scene, player.mesh, PLAYER_HEIGHT);

    const camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 3, CAMERA_RADIUS, Vector3.Zero(), this.scene);
    camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
    camera.inputs.removeByType("ArcRotateCameraMouseWheelInput");
    camera.lowerRadiusLimit = CAMERA_MIN_RADIUS;
    camera.upperRadiusLimit = CAMERA_RADIUS;
    camera.lowerBetaLimit = 0.4;
    camera.upperBetaLimit = 1.35;
    camera.panningSensibility = 0;
    camera.minZ = 0.1;
    camera.lockedTarget = player.cameraFocus;
    camera.attachControl(canvas, true);
    if (touch) camera.inputs.removeByType("ArcRotateCameraPointersInput");

    this.witch = new Witch(this.scene, level.witchWaypoints);
    buildWitchModel(this.scene, this.witch.mesh, WITCH_HEIGHT);
    this.witch.mesh.isVisible = false;
    this.scene.onBeforeRenderObservable.add(() => {
      player.hideCollider();
      playerModel.setVisible(!player.isHidden);
    });
    this.audio.attachUnlock(window);
    const hud = new DebugHud(document.body, touch);

    const tapRestart = (): void => {
      input.setVirtualAction("interact", true);
      input.setVirtualAction("interact", false);
    };
    const captureScreen = new CaptureScreen(document.body, { touch, onTap: tapRestart });
    const touchUI = touch
      ? new TouchUI(document.body, input, {
          onCameraDrag: (dx, dy) => {
            const next = applyCameraDrag({ alpha: camera.alpha, beta: camera.beta }, dx, dy, {
              sensitivity: 0.005,
              minBeta: camera.lowerBetaLimit ?? 0.4,
              maxBeta: camera.upperBetaLimit ?? 1.35,
            });
            camera.alpha = next.alpha;
            camera.beta = next.beta;
          },
        })
      : undefined;
    const state = new GameState();
    let graceUntil = Config.witch.spawnGraceSeconds;
    const restart = (): void => {
      level.door.reset();
      level.hidingSpot.reset();
      this.witch.reset();
      player.reset(level.spawn);
      this.noise.clear();
      state.restart();
      graceUntil = this.elapsed + Config.witch.spawnGraceSeconds;
      captureScreen.setVisible(false);
      touchUI?.setVisible(true);
    };

    this.controller = new PlayerController(player, input, () => camera.alpha);
    this.scene.onBeforeRenderObservable.add(() => {
      const delta = Math.min(this.engine.getDeltaTime() / 1000, MAX_FRAME_SECONDS);
      this.elapsed += delta;

      if (state.status === "CAPTURADO") {
        if (state.canRestart(this.elapsed) && input.wasPressed("interact")) restart();
        input.endFrame();
        return;
      }

      const at = player.mesh.position;
      const nearSpot = level.hidingSpot.canInteract(at);
      const canOpen = !player.isHidden && !nearSpot && level.door.canInteract(at);
      if (input.wasPressed("interact")) {
        if (player.isHidden) {
          const exit = level.hidingSpot.exit();
          if (exit) player.revealAt(exit);
        } else if (nearSpot) {
          if (level.hidingSpot.enter()) player.hideAt(level.hidingSpot.position);
        } else if (canOpen) {
          level.door.tryToggle(this.noise, this.audio, "player", this.elapsed, [at, this.witch.mesh.position]);
        }
      }
      level.door.autoOpenFor(this.witch.mesh.position, this.noise, this.audio, "witch", this.elapsed);
      this.witch.update(delta);
      if (player.isHidden) input.endFrame();
      else this.controller.update(delta);
      camera.radius = resolveCameraRadius(this.scene, player.cameraFocus.getAbsolutePosition(), camera.alpha, camera.beta, CAMERA_RADIUS, [player.mesh, this.witch.mesh]);

      const detected = !isInGrace(this.elapsed, graceUntil) && isDetected(this.witch.canSee(player.mesh), player.isHidden);
      if (detected) {
        state.capture(this.elapsed);
        captureScreen.setVisible(true);
        touchUI?.setVisible(false);
      }
      const action = player.isHidden ? "sair do armário" : nearSpot ? "esconder-se" : canOpen ? "porta" : "";
      touchUI?.setInteractLabel(action ? action[0]!.toUpperCase() + action.slice(1) : "");
      const hint = action ? `[E] ${action}` : "";
      hud.render(this.noise.recent(this.elapsed), this.elapsed, hint);
    });
  }

  start(): void {
    this.engine.runRenderLoop(() => {
      if (this.paused || (this.touch && isPortrait(window.innerWidth, window.innerHeight))) return;
      this.scene.render();
    });
    const resize = (): void => this.engine.resize();
    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", resize);
    document.addEventListener("visibilitychange", () => {
      this.paused = document.hidden;
      if (this.paused) this.audio.suspend();
      else this.audio.resume();
    });
  }
}
