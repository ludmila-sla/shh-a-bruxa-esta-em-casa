export type Clip = "Idle" | "Walking_A" | "Running_A" | "Walking_C" | "Crouch_Idle" | "Interact" | "PickUp" | "Death_A" | "Hit_A" | "Cheer" | "Spellcasting" | "Throw";

export interface PoseState {
  readonly moving: boolean;
  readonly running: boolean;
  readonly crouching: boolean;
  readonly captured: boolean;
  readonly celebrating: boolean;
  readonly activity: "idle" | "pocao" | "olhar" | "sentar" | null;
  readonly reaction: Clip | null;
}

export const NEUTRAL_POSE: PoseState = { moving: false, running: false, crouching: false, captured: false, celebrating: false, activity: null, reaction: null };

/** Escolhe o clipe de animação que representa o estado do personagem. */
export function selectClip(pose: PoseState): Clip {
  if (pose.captured) return "Death_A";
  if (pose.celebrating) return "Cheer";
  if (pose.reaction) return pose.reaction;
  if (pose.moving) return pose.crouching ? "Walking_C" : pose.running ? "Running_A" : "Walking_A";
  if (pose.crouching) return "Crouch_Idle";
  if (pose.activity === "pocao") return "Spellcasting";
  if (pose.activity === "olhar") return "Interact";
  return "Idle";
}

/** Move os pesos de mistura em direção ao clipe alvo, somando sempre 1. */
export function stepWeights(weights: Readonly<Record<string, number>>, target: string, dt: number, rate: number): Record<string, number> {
  const next: Record<string, number> = {};
  const delta = Math.min(1, Math.max(0, dt * rate));
  let sum = 0;
  for (const [name, value] of Object.entries(weights)) {
    const goal = name === target ? 1 : 0;
    const w = value + (goal - value) * delta;
    next[name] = w < 0.001 ? 0 : w;
    sum += next[name]!;
  }
  if (sum > 0) for (const name of Object.keys(next)) next[name] = next[name]! / sum;
  return next;
}
