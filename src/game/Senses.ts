import { Config, type NoiseSource } from "../core/Config";
import { FLOOR_HEIGHT } from "../world/mansion/Layout";
import type { Traits } from "./Traits";

/** O que a bruxa tem diante de si ao tentar perceber um jogador. */
export interface Glimpse {
  readonly hidden: boolean;
  readonly lit: boolean;
  readonly distance: number;
  readonly sameFloor: boolean;
  /** Está no cone de visão e sem obstáculo. */
  readonly inView: () => boolean;
  /** Não há parede entre os dois, em qualquer direção. */
  readonly clear: () => boolean;
}

/** Vê de fato: na visão com o lampião aceso, ou de perto e sem parede no meio. */
export function sees(glimpse: Glimpse, traits: Traits): boolean {
  if (glimpse.hidden) return false;
  if (glimpse.lit && glimpse.inView()) return true;
  return glimpse.sameFloor && glimpse.distance <= Math.max(traits.darkSense, traits.touchSense) && glimpse.clear();
}

export function perceives(glimpse: Glimpse, traits: Traits): boolean {
  if (glimpse.hidden) return false;
  if (glimpse.sameFloor && glimpse.distance <= Math.max(traits.presence, traits.touchSense)) return true;
  return sees(glimpse, traits);
}

/** Vale como ter visto a pessoa entrar no esconderijo: o faro da Lua não conta. */
export function witnessed(glimpse: Glimpse, traits: Traits): boolean {
  return glimpse.distance <= traits.hideSight && sees(glimpse, traits);
}

/** Passo de quem é barulhento: um nível acima na tabela de ruído. */
export function louden(source: NoiseSource): NoiseSource {
  if (source === "crouchWalk") return "walk";
  if (source === "walk") return "run";
  if (source === "run") return "dropObject";
  return source;
}

export function stepNoise(source: NoiseSource, traits: Traits, muffle: (s: NoiseSource) => NoiseSource): NoiseSource {
  if (traits.quiet) return muffle(source);
  return traits.loud ? louden(source) : source;
}

/** Andou muito menos do que tentou: bateu em parede ou móvel. */
export function bumped(intended: number, moved: number): boolean {
  return intended > 0 && moved < intended * Config.abilities.bumpRatio;
}

export function startles(listener: { x: number; y: number; z: number }, fall: { x: number; y: number; z: number }): boolean {
  if (Math.abs(listener.y - fall.y) > FLOOR_HEIGHT * 0.6) return false;
  return Math.hypot(listener.x - fall.x, listener.z - fall.z) <= Config.abilities.scareRadius;
}

const FLOOR_NAMES: Readonly<Record<number, string>> = { [-1]: "no porão", 0: "no térreo", 1: "no primeiro andar", 2: "no sótão" };

export function keyHint(floor: number): string {
  return `Lua sente a chave ${FLOOR_NAMES[floor] ?? "em algum lugar"}`;
}
