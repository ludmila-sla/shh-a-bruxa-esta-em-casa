import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3, Quaternion } from "@babylonjs/core/Maths/math.vector";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { applyAtmosphere } from "../art/Atmosphere";
import { APPEARANCES, WITCH_APPEARANCE, appearanceFor } from "../art/Appearance";
import { NEUTRAL_POSE } from "../art/Animation";
import { MODEL_YAW_OFFSET, spawnCharacter, type CharacterView } from "../art/CharacterModel";
import { loadAssets, type AssetLibrary } from "../assets/AssetLoader";
import { AudioManager } from "../audio/AudioManager";
import type { InputManager } from "../input/InputManager";
import { applyCameraDrag } from "../input/CameraDrag";
import { rotateWithRightButton } from "../input/CameraMouse";
import { EVENT_TEXT, EventScheduler, type ComicEvent } from "../game/Events";
import { Objective } from "../game/Objective";
import { loadSettings, saveSettings, type Settings } from "../game/Settings";
import { loadChoice, saveChoice } from "../game/CharacterChoice";
import { renderThumbnails } from "../art/Thumbnails";
import { FootstepClock, muffle, visionScale } from "../game/Stealth";
import { NetClient, type NetRole } from "../net/NetClient";
import { Interpolator, SEND_HZ, round2, type Action, type Incoming, type Snapshot } from "../net/protocol";
import { RemotePlayers } from "../net/RemotePlayers";
import { Player, PLAYER_HEIGHT } from "../player/Player";
import { PlayerController } from "../player/PlayerController";
import { CAMERA_MIN_RADIUS, capRadiusToCeiling, resolveCameraRadius } from "../player/CameraRig";
import { CaptureScreen, DebugHud } from "../ui/HUD";
import { Screens } from "../ui/Screens";
import { TouchUI } from "../ui/TouchUI";
import { NoiseSystem, type NoiseEvent } from "../world/NoiseSystem";
import type { Cell } from "../world/mansion/Grid";
import type { HideEntry, PropEntry } from "../world/mansion/Furnishing";
import { EXIT_POINT, EXIT_RADIUS, FLOOR_HEIGHT, MAIN_DOOR_ID, PLAYER_SPAWNS } from "../world/mansion/Layout";
import { Witch, WITCH_HEIGHT } from "../witch/Witch";
import type { HideCell, Perception, WitchState } from "../witch/WitchBrain";
import { buildWorld, type World } from "./World";
import { loadInterior } from "../world/mansion/Interior";
import { Config, type NoiseSource } from "./Config";
import { GameState, isInGrace } from "./GameState";
import { hardwareScalingLevel, isPortrait } from "./Render";

const CAMERA_RADIUS = 3.5;
const MAX_FRAME_SECONDS = 0.1;
const SAME_FLOOR = 2.2;
const REMOTE_IMMUNITY = 8;
const REMOTE_DEATH_ANIMATION = 2.5;
const SNAPSHOT_GRACE = 1.5;
const WITCH_STATES: readonly WitchState[] = ["PATRULHANDO", "INVESTIGANDO", "PROCURANDO", "PERSEGUINDO", "RETORNANDO"];

type Mode = "menu" | "solo" | "host" | "guest";

interface Target {
  readonly id: string;
  readonly mesh: Mesh;
  readonly hidden: boolean;
  readonly vision: number;
  readonly local: boolean;
}

interface LocalAction {
  readonly label: string;
  run(): void;
}

interface PropHome {
  readonly position: Vector3;
  readonly quaternion: Quaternion | null;
  readonly rotation: Vector3;
}

const wrapAngle = (angle: number): number => {
  const twoPi = Math.PI * 2;
  let a = angle % twoPi;
  if (a > Math.PI) a -= twoPi;
  if (a < -Math.PI) a += twoPi;
  return a;
};

const safeStore = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export class Game {
  private readonly engine: Engine;
  private readonly scene: Scene;
  private readonly camera: ArcRotateCamera;
  private readonly screens: Screens;
  private readonly audio = new AudioManager();
  private readonly noise = new NoiseSystem();
  private readonly state = new GameState();
  private readonly objective = new Objective();
  private readonly footsteps = new FootstepClock();
  private readonly events = new EventScheduler();
  private readonly heard = new WeakSet<NoiseEvent>();
  private readonly usedProps = new Set<string>();
  private readonly propHomes = new Map<string, PropHome>();
  private readonly remoteSteps = new Map<string, FootstepClock>();
  private readonly remoteImmunity = new Map<string, number>();
  private readonly remoteCapturedAt = new Map<string, number>();
  private readonly witchInterp = new Interpolator();
  private readonly net: NetClient;
  private readonly captureScreen: CaptureScreen;
  private readonly touchUI: TouchUI | undefined;
  private readonly hud: DebugHud;
  private readonly debug: boolean;
  private readonly store = safeStore();

  private settings: Settings;
  private mode: Mode = "menu";
  private world!: World;
  private assets: AssetLibrary | null = null;
  private player!: Player;
  private controller!: PlayerController;
  private witch!: Witch;
  private remotes!: RemotePlayers;
  private playerView: CharacterView | null = null;
  private localHide: HideEntry | null = null;
  private appearance = 0;
  private choice: number | null = null;
  private selector: { setSelected(index: number | null): void } | null = null;
  private spawnIndex = 0;
  private elapsed = 0;
  private graceUntil = 0;
  private paused = false;
  private won = false;
  private wonAt = 0;
  private ready = false;
  private roomCode = "";
  private lastObjective = "";
  private sendClock = 0;
  private snapSeq = 0;
  private lastActAt = -10;
  private witchStateIndex = 0;
  private witchMoving = false;
  private lastWitchPos = { x: 0, z: 0 };
  private freezeWitch = false;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly input: InputManager,
    private readonly touch = false,
  ) {
    this.debug = new URLSearchParams(window.location.search).has("debug");
    this.settings = loadSettings(this.store);
    this.audio.setVolume(this.settings.volume);
    this.engine = new Engine(canvas, !touch);
    this.engine.setHardwareScalingLevel(hardwareScalingLevel(window.devicePixelRatio, touch));
    this.scene = new Scene(this.engine);
    applyAtmosphere(this.scene, touch);
    this.screens = new Screens(document.body, touch);
    this.hud = new DebugHud(document.body, !this.debug);

    this.camera = new ArcRotateCamera("camera", -Math.PI / 2, Math.PI / 3, CAMERA_RADIUS, Vector3.Zero(), this.scene);
    this.camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
    this.camera.inputs.removeByType("ArcRotateCameraMouseWheelInput");
    this.camera.lowerRadiusLimit = CAMERA_MIN_RADIUS;
    this.camera.upperRadiusLimit = CAMERA_RADIUS;
    this.camera.lowerBetaLimit = 0.4;
    this.camera.upperBetaLimit = 1.35;
    this.camera.panningSensibility = 0;
    this.camera.minZ = 0.1;
    this.camera.attachControl(canvas, true);
    if (touch) this.camera.inputs.removeByType("ArcRotateCameraPointersInput");
    else rotateWithRightButton(this.camera);
    this.applySensitivity();

    const tapRestart = (): void => {
      input.setVirtualAction("interact", true);
      input.setVirtualAction("interact", false);
    };
    this.captureScreen = new CaptureScreen(document.body, { touch, onTap: tapRestart });
    this.touchUI = touch
      ? new TouchUI(document.body, input, {
          onCameraDrag: (dx, dy) => {
            const next = applyCameraDrag({ alpha: this.camera.alpha, beta: this.camera.beta }, dx, dy, {
              sensitivity: 0.005 * this.settings.sensitivity,
              minBeta: this.camera.lowerBetaLimit ?? 0.4,
              maxBeta: this.camera.upperBetaLimit ?? 1.35,
            });
            this.camera.alpha = next.alpha;
            this.camera.beta = next.beta;
          },
        })
      : undefined;
    this.touchUI?.setVisible(false);

    this.net = new NetClient({
      onRoom: (info) => this.onRoom(info.code, info.role),
      onPeer: (id, joined) => this.onPeer(id, joined),
      onMessage: (message) => this.onMessage(message),
      onClosed: (reason) => this.onClosed(reason),
    });
  }

  async start(): Promise<void> {
    this.audio.attachUnlock(window);
    const interior = loadInterior(this.scene).catch((error: unknown) => {
      console.error("Falha ao carregar os cômodos da mansão", error);
      return null;
    });
    try {
      this.assets = await loadAssets(this.scene, (p) => this.screens.setLoading(p.loaded, p.total));
    } catch (error) {
      console.error("Falha ao carregar modelos 3D", error);
      this.assets = null;
    }
    this.world = buildWorld(this.scene, this.assets, await interior);
    this.remotes = new RemotePlayers(this.scene, this.assets);
    this.buildActors();
    this.rememberProps();

    this.screens.buildMenu(this.settings, {
      onPlay: () => this.openSelect(() => this.begin("solo")),
      onHost: () =>
        this.openSelect(() => {
          this.screens.setMenuStatus("Criando sala...");
          this.net.host();
        }),
      onJoin: (code) => {
        const clean = code.trim().toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(clean)) {
          this.screens.setMenuStatus("Código inválido: use 6 letras ou números.");
          return;
        }
        this.openSelect(() => {
          this.screens.setMenuStatus("Entrando na sala...");
          this.net.join(clean);
        });
      },
      onSettings: (next) => {
        this.settings = next;
        saveSettings(this.store, next);
        this.audio.setVolume(next.volume);
        this.applySensitivity();
      },
    });
    this.choice = loadChoice(this.store);
    this.pendingAction = null;
    this.selector = this.screens.buildSelect(
      APPEARANCES,
      {
        onConfirm: (index) => {
          this.choice = index;
          saveChoice(this.store, index);
          this.setAppearance(index);
          this.screens.showSelect(false);
          const action = this.pendingAction;
          this.pendingAction = null;
          action?.();
        },
        onBack: () => {
          this.pendingAction = null;
          this.screens.showSelect(false);
        },
      },
      this.assets ? "" : "Modelos 3D indisponíveis: usando formas simples.",
    );
    if (!this.assets) this.screens.setMenuStatus("Modelos 3D indisponíveis: usando formas simples.");
    this.screens.hideLoading();
    this.screens.showMenu(true);
    this.setSpawn(0);
    this.resetWorld();
    this.respawnLocal();
    this.ready = true;
    if (this.assets) {
      this.screens.setPlayEnabled(false);
      this.screens.setMenuStatus("Preparando personagens...");
      void renderThumbnails(this.scene, APPEARANCES, this.assets.characters)
        .then((urls) => this.screens.setThumbnails(urls))
        .catch(() => undefined)
        .finally(() => {
          this.screens.setPlayEnabled(true);
          this.screens.setMenuStatus("");
        });
    }

    this.scene.onBeforeRenderObservable.add(() => {
      const dt = Math.min(this.engine.getDeltaTime() / 1000, MAX_FRAME_SECONDS);
      this.tick(dt);
    });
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
    if (this.debug) this.exposeDebug();
  }

  private pendingAction: (() => void) | null = null;

  private openSelect(action: () => void): void {
    if (!this.ready) return;
    this.pendingAction = action;
    this.selector?.setSelected(this.choice);
    this.screens.showSelect(true);
  }

  private applySensitivity(): void {
    const value = 1000 / this.settings.sensitivity;
    this.camera.angularSensibilityX = value;
    this.camera.angularSensibilityY = value;
  }

  private buildActors(): void {
    const grid = this.world.grid;
    const start = grid.cellPoint({ floor: 1, c: PLAYER_SPAWNS[0]![0], r: PLAYER_SPAWNS[0]![1] });
    this.player = new Player(this.scene, start);
    this.player.surface = (x, z, y) => grid.groundHeightAt(x, z, y);
    this.controller = new PlayerController(this.player, this.input, () => this.camera.alpha);
    this.camera.lockedTarget = this.player.cameraFocus;
    this.setAppearance(this.choice ?? 0);

    const hides: HideCell[] = [];
    for (const h of this.world.furnishing.hides) {
      const cell = grid.cellAt(h.spot.exitPoint.x, h.spot.exitPoint.z, h.floor * FLOOR_HEIGHT);
      if (cell) hides.push({ id: h.spec.id, cell });
    }
    this.witch = new Witch(this.scene, grid, hides);
    const container = this.assets?.characters[WITCH_APPEARANCE.character];
    if (container) this.witch.attachModel(spawnCharacter(this.scene, container, { ...WITCH_APPEARANCE, height: WITCH_HEIGHT }));
    this.lastWitchPos = this.witch.position;
  }

  private setAppearance(index: number): void {
    this.appearance = index % APPEARANCES.length;
    this.playerView?.dispose();
    this.playerView = null;
    const look = APPEARANCES[this.appearance]!;
    const container = this.assets?.characters[look.character];
    if (!container) return;
    const view = spawnCharacter(this.scene, container, { ...look, height: PLAYER_HEIGHT });
    view.root.parent = this.player.mesh;
    view.root.position.set(0, -PLAYER_HEIGHT / 2, 0);
    view.root.rotation.y = MODEL_YAW_OFFSET;
    this.playerView = view;
  }

  private rememberProps(): void {
    for (const entry of this.world.furnishing.props) {
      const node = entry.node;
      this.propHomes.set(entry.spec.id, {
        position: node.position.clone(),
        quaternion: node.rotationQuaternion?.clone() ?? null,
        rotation: node.rotation.clone(),
      });
    }
  }

  private setSpawn(index: number): void {
    this.spawnIndex = index % PLAYER_SPAWNS.length;
  }

  private spawnPoint(): { x: number; y: number; z: number } {
    const [c, r] = PLAYER_SPAWNS[this.spawnIndex]!;
    return this.world.grid.cellPoint({ floor: 1, c, r });
  }

  private begin(mode: Exclude<Mode, "menu">): void {
    if (!this.ready) return;
    this.mode = mode;
    this.remotes.clear();
    this.witchInterp.clear();
    this.remoteImmunity.clear();
    this.remoteCapturedAt.clear();
    this.remoteSteps.clear();
    if (mode === "solo") {
      this.setSpawn(Math.floor(Math.random() * PLAYER_SPAWNS.length));
    } else {
      this.setSpawn(appearanceFor(this.net.id));
    }
    this.setAppearance(this.choice ?? 0);
    this.resetWorld();
    this.respawnLocal();
    this.screens.showMenu(false);
    this.screens.setMenuStatus("");
    this.touchUI?.setVisible(true);
    this.audio.unlock();
    this.audio.startMusic();
  }

  private toMenu(message: string): void {
    this.mode = "menu";
    this.net.close();
    this.remotes.clear();
    this.roomCode = "";
    this.audio.stopMusic();
    this.captureScreen.setVisible(false);
    this.screens.showVictory(false, "");
    this.screens.setObjective(null);
    this.screens.setHint("");
    this.touchUI?.setVisible(false);
    this.resetWorld();
    this.respawnLocal();
    this.screens.showMenu(true);
    this.screens.setMenuStatus(message);
  }

  private resetWorld(): void {
    for (const entry of this.world.shell.doors) {
      entry.door.reset();
      if (entry.id === MAIN_DOOR_ID) entry.setLocked(true);
    }
    for (const h of this.world.furnishing.hides) h.spot.reset();
    this.localHide = null;
    this.world.furnishing.key.node.setEnabled(true);
    for (const entry of this.world.furnishing.props) this.restoreProp(entry);
    this.usedProps.clear();
    this.objective.reset();
    this.witch.reset();
    this.lastWitchPos = this.witch.position;
    this.noise.clear();
    this.events.reset(this.elapsed);
    this.footsteps.reset();
    this.won = false;
    this.screens.showVictory(false, "");
    this.lastObjective = "";
  }

  private respawnLocal(): void {
    const spawn = this.spawnPoint();
    this.localHide?.spot.reset();
    this.localHide = null;
    this.player.reset(spawn);
    this.player.mesh.position.y = spawn.y + PLAYER_HEIGHT / 2;
    this.state.restart();
    this.graceUntil = this.elapsed + Config.witch.spawnGraceSeconds;
    this.captureScreen.setVisible(false);
    if (this.mode !== "menu") this.touchUI?.setVisible(true);
    this.footsteps.reset();
  }

  private restoreProp(entry: PropEntry): void {
    const home = this.propHomes.get(entry.spec.id);
    if (!home) return;
    entry.node.setEnabled(true);
    entry.node.position.copyFrom(home.position);
    entry.node.rotationQuaternion = home.quaternion?.clone() ?? null;
    entry.node.rotation.copyFrom(home.rotation);
  }

  private get authority(): boolean {
    return this.mode === "solo" || this.mode === "host";
  }

  private tick(dt: number): void {
    if (!this.ready) return;
    this.elapsed += dt;
    const now = this.elapsed;
    this.player.hideCollider();
    const feet = { x: this.player.mesh.position.x, y: this.player.feetY, z: this.player.mesh.position.z };
    this.world.updateLights(feet, dt);

    if (this.mode === "menu") {
      this.camera.alpha += dt * 0.12;
      this.updateViews(dt, false, false);
      return;
    }

    const finished = this.state.status === "CAPTURADO" || this.won;
    if (finished) {
      const unlocked = this.won ? now - this.wonAt > 1 : this.state.canRestart(now);
      if (unlocked && this.input.wasPressed("interact")) this.onRestartRequested();
      this.input.endFrame();
    } else {
      this.playLocal(dt, now);
    }

    const frozen = this.won || (this.mode === "solo" && this.state.status === "CAPTURADO");
    if (!frozen && !this.freezeWitch) {
      if (this.authority) this.simulate(dt, now);
      else this.followWitch(dt);
    } else if (!this.authority) {
      this.followWitch(dt);
    }

    this.remotes.update(dt, now);
    this.sendNetwork(dt);
    this.updateCamera();
    this.spinKey(dt);
    this.updateViews(dt, this.state.status === "CAPTURADO", this.won);
    this.updateHud(now);
  }

  private onRestartRequested(): void {
    if (this.won) {
      this.resetWorld();
      this.respawnLocal();
      return;
    }
    if (this.mode === "solo") this.resetWorld();
    this.respawnLocal();
  }

  private playLocal(dt: number, now: number): void {
    const player = this.player;
    const action = this.findAction();
    if (this.input.wasPressed("interact") && action) action.run();
    this.updateInteractionUi(action);

    if (player.isHidden) {
      this.input.endFrame();
    } else {
      this.controller.update(dt);
      const st = this.input.getState();
      const raw = this.footsteps.tick({ moving: player.moving, crouching: st.crouch, running: st.run }, dt);
      const source = raw && APPEARANCES[this.appearance]?.quiet ? muffle(raw) : raw;
      if (source && this.authority) {
        this.noise.record({ x: player.mesh.position.x, y: player.feetY, z: player.mesh.position.z }, source, "player", now);
      }
      if (source === "walk" || source === "run") this.audio.cue("footstep");
    }

    if (this.objective.doorUnlocked && this.mainDoorOpen() && !this.won && !player.isHidden) {
      const dx = player.mesh.position.x - EXIT_POINT.x;
      const dz = player.mesh.position.z - EXIT_POINT.z;
      if (Math.hypot(dx, dz) <= EXIT_RADIUS && Math.abs(player.feetY) < FLOOR_HEIGHT * 0.5) this.reachExit();
    }
  }

  private mainDoorOpen(): boolean {
    return this.world.shell.doors.some((d) => d.id === MAIN_DOOR_ID && d.door.isOpen);
  }

  private reachExit(): void {
    if (this.mode === "guest") return;
    this.objective.reachExit();
    this.finishGame(true);
  }

  private finishGame(broadcast: boolean): void {
    if (this.won) return;
    this.won = true;
    this.wonAt = this.elapsed;
    this.audio.cue("win");
    this.screens.showVictory(true, this.touch ? "Toque no botão Interagir para jogar de novo" : "Pressione E ou Espaço para jogar de novo");
    if (broadcast && this.mode === "host") this.net.send({ t: "win" });
  }

  private captureLocal(): void {
    if (this.state.status === "CAPTURADO" || this.won) return;
    if (this.localHide) {
      const exit = this.localHide.spot.exit();
      if (exit) this.player.revealAt({ x: exit.x, z: exit.z });
      this.localHide = null;
    }
    this.state.capture(this.elapsed);
    this.captureScreen.setVisible(true);
    this.touchUI?.setVisible(false);
    this.audio.cue("lose");
  }

  private findAction(): LocalAction | null {
    const player = this.player;
    const feet = { x: player.mesh.position.x, y: player.feetY, z: player.mesh.position.z };
    if (player.isHidden) return { label: "Sair do esconderijo", run: () => this.leaveHide() };

    let spot: HideEntry | null = null;
    let best = Number.POSITIVE_INFINITY;
    for (const h of this.world.furnishing.hides) {
      if (!h.spot.canInteract(feet) || h.spot.isOccupied) continue;
      const d = Math.hypot(h.spot.position.x - feet.x, h.spot.position.z - feet.z);
      if (d < best) {
        best = d;
        spot = h;
      }
    }
    if (spot) {
      const target = spot;
      return { label: "Esconder-se", run: () => this.enterHide(target) };
    }

    const key = this.world.furnishing.key;
    if (!this.objective.keyTaken && Math.abs(feet.y - key.floor * FLOOR_HEIGHT) <= SAME_FLOOR && Math.hypot(key.x - feet.x, key.z - feet.z) <= Config.player.interactDistance) {
      return { label: "Pegar a chave", run: () => this.takeKey(true) };
    }

    const doors = this.world.shell.doors;
    let doorIndex = -1;
    best = Number.POSITIVE_INFINITY;
    doors.forEach((entry, i) => {
      if (!entry.door.canInteract(feet)) return;
      const d = Math.hypot(entry.door.position.x - feet.x, entry.door.position.z - feet.z);
      if (d < best) {
        best = d;
        doorIndex = i;
      }
    });
    if (doorIndex >= 0) {
      const entry = doors[doorIndex]!;
      if (entry.locked) {
        if (this.objective.keyTaken) return { label: "Destrancar a porta", run: () => this.unlockMainDoor(true) };
        return { label: "Porta trancada", run: () => this.screens.toast("A porta está trancada. Procure a chave no sótão.") };
      }
      return { label: entry.door.isOpen ? "Fechar porta" : "Abrir porta", run: () => this.toggleDoor(doorIndex) };
    }

    let propEntry: PropEntry | null = null;
    best = Number.POSITIVE_INFINITY;
    for (const p of this.world.furnishing.props) {
      if (this.usedProps.has(p.spec.id)) continue;
      if (Math.abs(feet.y - p.spec.floor * FLOOR_HEIGHT) > SAME_FLOOR) continue;
      const d = Math.hypot(p.home.x - feet.x, p.home.z - feet.z);
      if (d <= Config.player.interactDistance && d < best) {
        best = d;
        propEntry = p;
      }
    }
    if (propEntry) {
      const target = propEntry;
      const label = target.spec.kind === "vaso" ? "Derrubar o vaso" : target.spec.kind === "radio" ? "Derrubar o rádio" : "Derrubar o quadro";
      return { label, run: () => this.dropProp(target, "player", true) };
    }
    return null;
  }

  private updateInteractionUi(action: LocalAction | null): void {
    const label = action?.label ?? "";
    this.touchUI?.setInteractLabel(label);
    this.screens.setHint(this.touch || !label ? "" : `[E] ${label}`);
  }

  private enterHide(entry: HideEntry): void {
    if (!entry.spot.enter()) return;
    this.localHide = entry;
    this.player.hideAt({ x: entry.spot.position.x, z: entry.spot.position.z });
  }

  private leaveHide(): void {
    const entry = this.localHide;
    if (!entry) return;
    const exit = entry.spot.exit();
    this.localHide = null;
    if (exit) this.player.revealAt({ x: exit.x, z: exit.z });
  }

  private takeKey(local: boolean): void {
    if (!this.objective.takeKey()) return;
    this.world.furnishing.key.node.setEnabled(false);
    this.audio.cue("pickup");
    this.screens.toast(local ? "Você pegou a chave dourada!" : "Alguém pegou a chave dourada!");
    if (local) this.sendAct("key", "chave", 1);
  }

  private unlockMainDoor(local: boolean): void {
    if (!this.objective.unlockDoor()) return;
    const main = this.world.shell.doors.find((d) => d.id === MAIN_DOOR_ID);
    main?.setLocked(false);
    this.audio.cue("unlock");
    this.screens.toast("Porta destrancada! Corra!");
    if (local) this.sendAct("unlock", MAIN_DOOR_ID, 1);
  }

  private toggleDoor(index: number): void {
    const entry = this.world.shell.doors[index];
    if (!entry) return;
    const actors = [{ x: this.player.mesh.position.x, y: this.player.feetY, z: this.player.mesh.position.z }, { x: this.witch.position.x, y: this.witch.floorY, z: this.witch.position.z }];
    const event = entry.door.tryToggle(this.noise, this.audio, "player", this.elapsed, actors);
    if (event) this.sendAct("door", `d${index}`, entry.door.isOpen ? 1 : 0);
  }

  private dropProp(entry: PropEntry, origin: string, local: boolean): void {
    if (this.usedProps.has(entry.spec.id)) return;
    this.usedProps.add(entry.spec.id);
    const broken = entry.spec.kind === "vaso";
    const floorY = entry.spec.floor * FLOOR_HEIGHT;
    if (broken) {
      entry.node.setEnabled(false);
    } else {
      entry.node.rotationQuaternion = null;
      entry.node.rotation.set(Math.PI / 2, 0, 0);
      entry.node.position.y = floorY + 0.15;
    }
    const source: NoiseSource = broken ? "breakObject" : "dropObject";
    this.noise.record({ x: entry.home.x, y: floorY, z: entry.home.z }, source, origin, this.elapsed);
    this.audio.cue("crash");
    if (local) this.sendAct("prop", entry.spec.id, 1);
  }

  private sendAct(kind: Action["kind"], id: string, v: 0 | 1): void {
    this.lastActAt = this.elapsed;
    if (this.mode === "host" || this.mode === "guest") this.net.send({ t: "act", kind, id, v });
  }

  private simulate(dt: number, now: number): void {
    const witch = this.witch;
    const grid = this.world.grid;
    const witchPoint = { x: witch.position.x, y: witch.floorY, z: witch.position.z };
    for (const entry of this.world.shell.doors) {
      if (!entry.locked) entry.door.autoOpenFor(witchPoint, this.noise, this.audio, "witch", now);
    }

    const targets = this.collectTargets(now);
    this.stepRemoteFootsteps(dt, now);
    this.runComicEvents(now);

    let best: { cell: Cell; distance: number } | null = null;
    for (const t of targets) {
      if (t.local && isInGrace(now, this.graceUntil)) continue;
      const feetY = t.mesh.position.y - PLAYER_HEIGHT / 2;
      const distance = Math.hypot(t.mesh.position.x - witchPoint.x, t.mesh.position.z - witchPoint.z);
      const near = !t.hidden && Math.abs(feetY - witchPoint.y) <= SAME_FLOOR && distance <= Config.witch.proximitySense;
      if (!near && !witch.canSee({ mesh: t.mesh, hidden: t.hidden }, t.vision)) continue;
      const cell = grid.cellAt(t.mesh.position.x, t.mesh.position.z, feetY);
      if (cell && (!best || distance < best.distance)) best = { cell, distance };
    }

    let heardNoise: Cell | null = null;
    let heardDoor: Cell | null = null;
    let displaced: Cell | null = null;
    for (const event of this.noise.audibleAt(witchPoint, now)) {
      if (event.origin === "witch" || this.heard.has(event)) continue;
      this.heard.add(event);
      const cell = grid.cellAt(event.position.x, event.position.z, event.position.y);
      if (!cell) continue;
      if (event.origin === "player") {
        if (event.source === "doorQuiet" || event.source === "doorRusty") heardDoor = cell;
        else heardNoise = cell;
      } else {
        displaced = cell;
      }
    }

    const perception: Perception = { playerVisible: best?.cell ?? null, noise: heardNoise, doorOpened: heardDoor, displaced };
    const before = witch.state;
    const out = witch.update(dt, perception);
    if (out.state === "PERSEGUINDO" && before !== "PERSEGUINDO") this.audio.cue("alert");
    this.witchStateIndex = Math.max(0, WITCH_STATES.indexOf(out.state));
    const moved = Math.hypot(witch.position.x - this.lastWitchPos.x, witch.position.z - this.lastWitchPos.z);
    this.witchMoving = moved / Math.max(dt, 1e-3) > 0.2;
    this.lastWitchPos = witch.position;

    for (const t of targets) {
      if (t.local && isInGrace(now, this.graceUntil)) continue;
      const feetY = t.mesh.position.y - PLAYER_HEIGHT / 2;
      let caught = false;
      if (out.state === "PERSEGUINDO" && !t.hidden && Math.abs(feetY - witchPoint.y) <= SAME_FLOOR) {
        const d = Math.hypot(t.mesh.position.x - witch.position.x, t.mesh.position.z - witch.position.z);
        caught = d <= Config.witch.captureDistance;
      }
      if (!caught && out.inspect && t.hidden) caught = this.occupies(t, out.inspect);
      if (caught) this.capture(t, now);
    }
  }

  private occupies(t: Target, spotId: string): boolean {
    const entry = this.world.furnishing.hides.find((h) => h.spec.id === spotId);
    if (!entry) return false;
    if (t.local) return this.localHide === entry;
    const feetY = t.mesh.position.y - PLAYER_HEIGHT / 2;
    if (Math.abs(feetY - entry.floor * FLOOR_HEIGHT) > SAME_FLOOR) return false;
    return Math.hypot(t.mesh.position.x - entry.spot.position.x, t.mesh.position.z - entry.spot.position.z) < 0.8;
  }

  private capture(t: Target, now: number): void {
    if (t.local) {
      this.captureLocal();
      return;
    }
    this.remoteImmunity.set(t.id, now + REMOTE_IMMUNITY);
    this.remoteCapturedAt.set(t.id, now);
    this.net.send({ t: "cap", target: t.id });
  }

  private collectTargets(now: number): Target[] {
    const targets: Target[] = [];
    const st = this.input.getState();
    if (this.state.status !== "CAPTURADO") {
      targets.push({
        id: "local",
        mesh: this.player.mesh,
        hidden: this.player.isHidden,
        vision: visionScale({ crouching: st.crouch, running: st.run && this.player.moving }),
        local: true,
      });
    }
    for (const remote of this.remotes.list()) {
      const until = this.remoteImmunity.get(remote.id) ?? 0;
      const capturedAt = this.remoteCapturedAt.get(remote.id);
      remote.captured = capturedAt !== undefined && now - capturedAt < REMOTE_DEATH_ANIMATION;
      if (now < until) continue;
      targets.push({
        id: remote.id,
        mesh: remote.mesh,
        hidden: remote.hidden,
        vision: visionScale({ crouching: remote.movement === 3, running: remote.movement === 2 }),
        local: false,
      });
    }
    return targets;
  }

  private stepRemoteFootsteps(dt: number, now: number): void {
    for (const remote of this.remotes.list()) {
      let clock = this.remoteSteps.get(remote.id);
      if (!clock) {
        clock = new FootstepClock();
        this.remoteSteps.set(remote.id, clock);
      }
      const walking = remote.movement > 0 && !remote.hidden;
      const raw = clock.tick({ moving: walking, crouching: remote.movement === 3, running: remote.movement === 2 }, dt);
      const source = raw && remote.quiet ? muffle(raw) : raw;
      if (source) {
        this.noise.record({ x: remote.mesh.position.x, y: remote.mesh.position.y - PLAYER_HEIGHT / 2, z: remote.mesh.position.z }, source, "player", now);
      }
    }
    if (this.mode === "host") {
      for (const remote of this.remotes.list()) {
        if (!this.objective.doorUnlocked || !this.mainDoorOpen() || remote.hidden) continue;
        const feetY = remote.mesh.position.y - PLAYER_HEIGHT / 2;
        if (Math.abs(feetY) < FLOOR_HEIGHT * 0.5 && Math.hypot(remote.mesh.position.x - EXIT_POINT.x, remote.mesh.position.z - EXIT_POINT.z) <= EXIT_RADIUS) {
          this.objective.reachExit();
          this.finishGame(true);
        }
      }
    }
  }

  private runComicEvents(now: number): void {
    const doors = this.world.shell.doors;
    const props = this.world.furnishing.props.filter((p) => !this.usedProps.has(p.spec.id));
    const droppable = props.filter((p) => p.spec.kind !== "quadro");
    const paintings = props.filter((p) => p.spec.kind === "quadro");
    const swingable = doors.map((d, i) => ({ d, i })).filter(({ d }) => !d.locked && !d.door.isOpen);
    const available: ComicEvent[] = ["rato"];
    if (droppable.length > 0) available.push("gato");
    if (paintings.length > 0) available.push("quadro");
    if (swingable.length > 0) available.push("porta");
    if (this.player.moving && !this.player.isHidden && this.state.status !== "CAPTURADO") available.push("tropeco");
    const event = this.events.poll(now, available);
    if (!event) return;
    const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
    switch (event) {
      case "gato":
        this.dropProp(pick(droppable), "event", true);
        this.audio.cue("meow");
        break;
      case "quadro":
        this.dropProp(pick(paintings), "event", true);
        break;
      case "rato":
        this.audio.cue("squeak");
        break;
      case "porta": {
        const choice = pick(swingable);
        const ev = choice.d.door.toggle(this.noise, this.audio, "event", now);
        if (ev) this.sendAct("door", `d${choice.i}`, choice.d.door.isOpen ? 1 : 0);
        break;
      }
      case "tropeco":
        this.noise.record({ x: this.player.mesh.position.x, y: this.player.feetY, z: this.player.mesh.position.z }, "dropObject", "player", now);
        this.audio.cue("crash");
        break;
    }
    this.screens.toast(EVENT_TEXT[event]);
  }

  private followWitch(dt: number): void {
    const sample = this.witchInterp.at(this.elapsed);
    if (!sample) return;
    this.witch.follow(sample, this.witchMoving, this.witchStateIndex === 3, dt);
  }

  private sendNetwork(dt: number): void {
    if (this.mode !== "host" && this.mode !== "guest") return;
    this.sendClock += dt;
    if (this.sendClock < 1 / SEND_HZ) return;
    this.sendClock = 0;
    const p = this.player;
    const st = this.input.getState();
    const mv = p.isHidden ? 0 : st.crouch ? 3 : p.moving ? (st.run ? 2 : 1) : 0;
    this.net.send({
      t: "state",
      x: round2(p.mesh.position.x),
      y: round2(p.feetY),
      z: round2(p.mesh.position.z),
      yaw: round2(wrapAngle(p.mesh.rotation.y)),
      mv: mv as 0 | 1 | 2 | 3,
      hid: p.isHidden ? 1 : 0,
      ap: this.appearance,
    });
    if (this.mode === "host") {
      this.net.send({
        t: "snap",
        seq: this.snapSeq++,
        wx: round2(this.witch.position.x),
        wy: round2(this.witch.floorY),
        wz: round2(this.witch.position.z),
        wyaw: round2(wrapAngle(this.witch.mesh.rotation.y)),
        ws: this.witchStateIndex,
        wmv: this.witchMoving ? 1 : 0,
        key: this.objective.keyTaken ? 1 : 0,
        unlocked: this.objective.doorUnlocked ? 1 : 0,
      });
    }
  }

  private onRoom(code: string, role: NetRole): void {
    this.roomCode = code;
    this.begin(role === "host" ? "host" : "guest");
    this.screens.toast(role === "host" ? `Sala criada. Código: ${code}` : `Você entrou na sala ${code}`, 6);
  }

  private onPeer(id: string, joined: boolean): void {
    if (this.mode === "menu") return;
    if (joined) {
      this.screens.toast("Um jogador entrou na mansão.");
    } else {
      this.remotes.remove(id);
      this.remoteSteps.delete(id);
      this.remoteImmunity.delete(id);
      this.remoteCapturedAt.delete(id);
      this.screens.toast("Um jogador saiu da mansão.");
    }
  }

  private onClosed(reason: string): void {
    const text =
      reason === "anfitriao-saiu"
        ? "O anfitrião saiu da sala."
        : reason === "sem-conexao"
          ? "Não foi possível conectar ao servidor de salas."
          : reason === "sala-inexistente" || reason === "room-not-found"
            ? "Sala não encontrada."
            : reason === "sala-cheia" || reason === "room-full"
              ? "A sala está cheia."
              : "Conexão encerrada.";
    this.toMenu(text);
  }

  private onMessage(message: Incoming): void {
    const now = this.elapsed;
    switch (message.t) {
      case "state":
        if (this.mode !== "menu") this.remotes.apply(message, now);
        return;
      case "snap":
        if (this.mode === "guest") this.applySnapshot(message, now);
        return;
      case "act":
        if (this.mode !== "menu") this.applyAct(message, now);
        return;
      case "cap":
        if (this.mode === "guest" && message.target === this.net.id) this.captureLocal();
        return;
      case "win":
        if (this.mode === "guest") this.finishGame(false);
        return;
    }
  }

  private applySnapshot(snap: Snapshot, now: number): void {
    this.witchInterp.push({ time: now, x: snap.wx, y: snap.wy, z: snap.wz, yaw: snap.wyaw });
    this.witchStateIndex = snap.ws;
    this.witchMoving = snap.wmv === 1;
    const recentAct = now - this.lastActAt < SNAPSHOT_GRACE;
    if (snap.key === 1 && !this.objective.keyTaken) this.takeKey(false);
    if (snap.unlocked === 1 && !this.objective.doorUnlocked) this.unlockMainDoor(false);
    if (snap.key === 0 && this.objective.keyTaken && !recentAct) {
      this.objective.reset();
      this.world.furnishing.key.node.setEnabled(true);
      this.world.shell.doors.find((d) => d.id === MAIN_DOOR_ID)?.setLocked(true);
    }
  }

  private applyAct(act: Incoming & { t: "act" }, now: number): void {
    switch (act.kind) {
      case "key":
        this.takeKey(false);
        return;
      case "unlock":
        this.unlockMainDoor(false);
        return;
      case "door": {
        const index = Number(act.id.slice(1));
        const entry = this.world.shell.doors[index];
        if (!entry || entry.locked || entry.door.isOpen === (act.v === 1)) return;
        entry.door.toggle(this.noise, this.audio, this.authority ? "player" : "remote", now);
        return;
      }
      case "prop": {
        const entry = this.world.furnishing.props.find((p) => p.spec.id === act.id);
        if (entry) this.dropProp(entry, this.authority ? "player" : "remote", false);
        return;
      }
    }
  }

  private updateCamera(): void {
    const player = this.player;
    const focus = player.cameraFocus.getAbsolutePosition();
    const ignored: Mesh[] = [player.mesh, this.witch.mesh, ...this.remotes.list().map((r) => r.mesh)];
    const wall = resolveCameraRadius(this.scene, focus, this.camera.alpha, this.camera.beta, CAMERA_RADIUS, ignored);
    const ceiling = this.world.grid.ceilingY(player.mesh.position.x, player.mesh.position.z, player.feetY);
    this.camera.radius = Math.min(wall, capRadiusToCeiling(focus.y, this.camera.beta, ceiling, CAMERA_RADIUS));
  }

  private spinKey(dt: number): void {
    if (!this.objective.keyTaken) this.world.furnishing.key.node.rotation.y += dt * 1.6;
  }

  private updateViews(dt: number, captured: boolean, celebrating: boolean): void {
    const view = this.playerView;
    if (!view) return;
    const st = this.input.getState();
    const moving = this.mode !== "menu" && this.player.moving && !this.player.isHidden;
    view.setVisible(!this.player.isHidden);
    view.setPose({
      ...NEUTRAL_POSE,
      moving,
      running: moving && st.run,
      crouching: this.mode !== "menu" && st.crouch,
      captured,
      celebrating,
    });
    view.update(dt);
    if (this.mode === "menu") this.witch.follow({ x: this.witch.position.x, y: this.witch.floorY, z: this.witch.position.z, yaw: this.witch.mesh.rotation.y }, false, false, dt);
  }

  private updateHud(now: number): void {
    const base = this.objective.text;
    const text = this.roomCode ? `${base}  |  Sala ${this.roomCode}` : base;
    if (text !== this.lastObjective) {
      this.lastObjective = text;
      this.screens.setObjective(text);
    }
    if (this.debug) this.hud.render(this.noise.recent(now), now, `${this.witch.state} andar=${Math.round(this.player.feetY / FLOOR_HEIGHT)}`);
  }

  private exposeDebug(): void {
    const api = {
      play: () => this.begin("solo"),
      teleport: (x: number, floor: number, z: number) => {
        this.player.mesh.position.set(x, floor * FLOOR_HEIGHT + PLAYER_HEIGHT / 2, z);
      },
      look: (alpha: number, beta: number) => {
        this.camera.alpha = alpha;
        this.camera.beta = beta;
      },
      freezeWitch: (value: boolean) => {
        this.freezeWitch = value;
      },
      witchTo: (x: number, floor: number, z: number) => {
        this.witch.mesh.position.set(x, floor * FLOOR_HEIGHT + WITCH_HEIGHT / 2, z);
      },
      info: () => ({
        mode: this.mode,
        witch: this.witch.state,
        status: this.state.status,
        objective: this.objective.stage,
        fps: this.engine.getFps(),
        meshes: this.scene.meshes.length,
        activeMeshes: this.scene.getActiveMeshes().length,
        lights: this.scene.lights.filter((l) => l.isEnabled()).length,
        triangles: Math.round(this.scene.getActiveIndices() / 3),
        visibleTriangles: Math.round(
          this.scene.getActiveMeshes().data.slice(0, this.scene.getActiveMeshes().length).reduce((n, m) => n + m.getTotalIndices() / 3, 0),
        ),
        player: { x: this.player.mesh.position.x, y: this.player.feetY, z: this.player.mesh.position.z },
        missingModels: this.world.missingModels,
      }),
    };
    (window as unknown as { __shhh?: typeof api }).__shhh = api;
  }
}
