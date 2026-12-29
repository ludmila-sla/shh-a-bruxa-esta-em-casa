import type { Scene } from "@babylonjs/core/scene";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { APPEARANCES } from "../art/Appearance";
import { NEUTRAL_POSE } from "../art/Animation";
import { MODEL_YAW_OFFSET, spawnCharacter, type CharacterView } from "../art/CharacterModel";
import { createLanternModel, type LanternModel } from "../art/LanternModel";
import type { LanternCode } from "../game/Lantern";
import { traitsFor, type Traits } from "../game/Traits";
import type { AssetLibrary } from "../assets/AssetLoader";
import { PLAYER_HEIGHT, approachAngle } from "../player/Player";
import { Interpolator, type PlayerState } from "./protocol";

const CROUCH_MOVE_SPEED = 0.2;

export function remoteMoving(movement: number, distance: number, dt: number): boolean {
  return movement === 3 ? distance > CROUCH_MOVE_SPEED * dt : movement > 0;
}

export interface RemotePlayer {
  readonly id: string;
  readonly mesh: Mesh;
  readonly view: CharacterView | null;
  readonly interp: Interpolator;
  hidden: boolean;
  movement: number;
  captured: boolean;
  readonly traits: Traits;
  readonly lamp: LanternModel;
  lantern: LanternCode;
}

/** Jogadores remotos: modelo, interpolação e estado anunciado por cada um. */
export class RemotePlayers {
  private readonly players = new Map<string, RemotePlayer>();

  constructor(
    private readonly scene: Scene,
    private readonly assets: AssetLibrary | null,
  ) {}

  list(): readonly RemotePlayer[] {
    return [...this.players.values()];
  }

  get(id: string): RemotePlayer | undefined {
    return this.players.get(id);
  }

  ensure(id: string, appearance: number): RemotePlayer {
    const existing = this.players.get(id);
    if (existing) return existing;
    const mesh = MeshBuilder.CreateCapsule(`remote-${id}`, { height: PLAYER_HEIGHT, radius: 0.4 }, this.scene);
    mesh.isVisible = false;
    mesh.isPickable = false;
    mesh.checkCollisions = false;
    const look = APPEARANCES[appearance % APPEARANCES.length]!;
    const container = this.assets?.characters[look.character];
    let view: CharacterView | null = null;
    if (container) {
      view = spawnCharacter(this.scene, container, { ...look, height: PLAYER_HEIGHT });
      view.root.parent = mesh;
      view.root.position.set(0, -PLAYER_HEIGHT / 2, 0);
    }
    const remote: RemotePlayer = { id, mesh, view, interp: new Interpolator(), hidden: false, movement: 0, captured: false, traits: traitsFor(look.id), lamp: createLanternModel(this.scene, `lampiao-${id}`), lantern: 0 };
    remote.lamp.node.parent = mesh;
    remote.lamp.node.position.set(0.38, -0.3, 0.22);
    remote.lamp.show(0);
    this.players.set(id, remote);
    return remote;
  }

  apply(state: PlayerState & { readonly from: string }, now: number): void {
    const remote = this.ensure(state.from, state.ap);
    remote.interp.push({ time: now, x: state.x, y: state.y, z: state.z, yaw: state.yaw });
    remote.hidden = state.hid === 1;
    remote.movement = state.mv;
    remote.lantern = state.lt;
  }

  remove(id: string): void {
    const remote = this.players.get(id);
    if (!remote) return;
    remote.view?.dispose();
    remote.lamp.dispose();
    remote.mesh.dispose();
    this.players.delete(id);
  }

  clear(): void {
    for (const id of [...this.players.keys()]) this.remove(id);
  }

  update(dt: number, now: number): void {
    for (const remote of this.players.values()) {
      const sample = remote.interp.at(now);
      let distance = 0;
      if (sample) {
        distance = Math.hypot(sample.x - remote.mesh.position.x, sample.z - remote.mesh.position.z);
        remote.mesh.position.set(sample.x, sample.y + PLAYER_HEIGHT / 2, sample.z);
        remote.mesh.rotation.y = approachAngle(remote.mesh.rotation.y, sample.yaw, Math.min(1, dt * 12));
      }
      remote.lamp.show(remote.hidden ? 0 : remote.lantern);
      if (remote.view) {
        remote.view.root.rotation.y = MODEL_YAW_OFFSET;
        remote.view.setVisible(!remote.hidden);
        remote.view.setPose({ ...NEUTRAL_POSE, moving: remoteMoving(remote.movement, distance, dt), running: remote.movement === 2, crouching: remote.movement === 3, captured: remote.captured });
        remote.view.update(dt);
      }
    }
  }
}
