import { EVENT_TEXT, type ComicEvent } from "../game/Events";
import type { LanternCode } from "../game/Lantern";

export const SEND_HZ = 12;
export const NET_LIMITS = { coord: 200, floors: 4, depth: 5 } as const;

export type Movement = 0 | 1 | 2 | 3;

export interface PlayerState {
  readonly t: "state";
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly mv: Movement;
  readonly hid: 0 | 1;
  readonly ap: number;
  readonly lt: LanternCode;
}

export interface Snapshot {
  readonly t: "snap";
  readonly seq: number;
  readonly wx: number;
  readonly wy: number;
  readonly wz: number;
  readonly wyaw: number;
  readonly ws: number;
  readonly wmv: 0 | 1;
  readonly key: 0 | 1;
  readonly ks: number;
  readonly unlocked: 0 | 1;
}

export interface Action {
  readonly t: "act";
  readonly kind: "key" | "unlock" | "door" | "prop" | "noise";
  readonly id: string;
  readonly v: 0 | 1;
}

export interface Capture {
  readonly t: "cap";
  readonly target: string;
}

export interface Win {
  readonly t: "win";
}

export interface Scare {
  readonly t: "evt";
  readonly id: ComicEvent;
}

export type GameMessage = PlayerState | Snapshot | Action | Capture | Win | Scare;
export type Incoming = GameMessage & { readonly from: string };

const isNum = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const isBit = (v: unknown): v is 0 | 1 => v === 0 || v === 1;
const isId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(v);

const COORD = NET_LIMITS.coord;
const HEIGHT = NET_LIMITS.floors * 4;

/** Valida e normaliza uma mensagem de jogo recebida da rede. */
export function parseGameMessage(raw: unknown): Incoming | null {
  if (typeof raw !== "object" || raw === null) return null;
  const m = raw as Record<string, unknown>;
  if (!isId(m.from)) return null;
  const from = m.from;
  switch (m.t) {
    case "state":
      if (isNum(m.x, -COORD, COORD) && isNum(m.y, -NET_LIMITS.depth, HEIGHT) && isNum(m.z, -COORD, COORD) && isNum(m.yaw, -10, 10) && isNum(m.mv, 0, 3) && Number.isInteger(m.mv) && isBit(m.hid) && isNum(m.ap, 0, 8) && Number.isInteger(m.ap) && isNum(m.lt, 0, 2) && Number.isInteger(m.lt)) {
        return { t: "state", x: m.x, y: m.y, z: m.z, yaw: m.yaw, mv: m.mv as Movement, hid: m.hid, ap: m.ap, lt: m.lt as LanternCode, from };
      }
      return null;
    case "snap":
      if (isNum(m.seq, 0, 1e9) && isNum(m.wx, -COORD, COORD) && isNum(m.wy, -NET_LIMITS.depth, HEIGHT) && isNum(m.wz, -COORD, COORD) && isNum(m.wyaw, -10, 10) && isNum(m.ws, 0, 4) && Number.isInteger(m.ws) && isBit(m.wmv) && isBit(m.key) && isNum(m.ks, 0, 31) && Number.isInteger(m.ks) && isBit(m.unlocked)) {
        return { t: "snap", seq: m.seq, wx: m.wx, wy: m.wy, wz: m.wz, wyaw: m.wyaw, ws: m.ws, wmv: m.wmv, key: m.key, ks: m.ks, unlocked: m.unlocked, from };
      }
      return null;
    case "act":
      if ((m.kind === "key" || m.kind === "unlock" || m.kind === "door" || m.kind === "prop" || m.kind === "noise") && isId(m.id) && isBit(m.v)) {
        return { t: "act", kind: m.kind, id: m.id, v: m.v, from };
      }
      return null;
    case "cap":
      return isId(m.target) ? { t: "cap", target: m.target, from } : null;
    case "win":
      return { t: "win", from };
    case "evt":
      return typeof m.id === "string" && Object.hasOwn(EVENT_TEXT, m.id) ? { t: "evt", id: m.id as ComicEvent, from } : null;
    default:
      return null;
  }
}

export const round2 = (v: number): number => Math.round(v * 100) / 100;

export interface Sample {
  readonly time: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/** Buffer de interpolação: devolve a pose 100 ms atrás do mais recente. */
export class Interpolator {
  private samples: Sample[] = [];

  constructor(private readonly delay = 0.1) {}

  push(sample: Sample): void {
    this.samples.push(sample);
    if (this.samples.length > 20) this.samples.shift();
  }

  clear(): void {
    this.samples = [];
  }

  at(now: number): Sample | null {
    const list = this.samples;
    if (list.length === 0) return null;
    const t = now - this.delay;
    if (t <= list[0]!.time) return list[0]!;
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1]!;
      const b = list[i]!;
      if (t <= b.time) {
        const k = (t - a.time) / Math.max(1e-6, b.time - a.time);
        let dyaw = b.yaw - a.yaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        return { time: t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + dyaw * k };
      }
    }
    return list[list.length - 1]!;
  }
}
