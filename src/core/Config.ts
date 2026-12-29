export type NoiseLevel = "veryLow" | "low" | "medium" | "high" | "veryHigh";

export type NoiseSource =
  | "walk"
  | "crouchWalk"
  | "run"
  | "doorQuiet"
  | "doorRusty"
  | "dropObject"
  | "breakObject"
  | "shout";

export const Config = {
  noise: {
    intensity: {
      veryLow: 0.1,
      low: 0.25,
      medium: 0.5,
      high: 0.75,
      veryHigh: 1,
    } satisfies Record<NoiseLevel, number>,
    radius: {
      veryLow: 2,
      low: 5,
      medium: 9,
      high: 14,
      veryHigh: 20,
    } satisfies Record<NoiseLevel, number>,
    sources: {
      walk: "low",
      crouchWalk: "veryLow",
      run: "medium",
      doorQuiet: "veryLow",
      doorRusty: "high",
      dropObject: "high",
      breakObject: "veryHigh",
      shout: "veryHigh",
    } satisfies Record<NoiseSource, NoiseLevel>,
    investigateThreshold: 0.2,
    lifetimeSeconds: 8,
    hudMaxEntries: 5,
  },
  witch: {
    walkSpeed: 1.6,
    chaseSpeed: 3.4,
    waypointReachDistance: 0.5,
    waypointWaitSeconds: 2,
    vision: {
      distance: 10,
      halfAngleDegrees: 45,
      eyeHeight: 1.6,
    },
    investigateSpeed: 2.2,
    loseSightSeconds: 2.5,
    searchSeconds: 6,
    inspectSeconds: 1.5,
    pullSeconds: 0.9,
    inspectRadius: 8,
    captureDistance: 1.2,
    spawnGraceSeconds: 6,
    stuckSeconds: 2,
  },
  stealth: {
    crouchVisionScale: 0.5,
    runVisionScale: 1.25,
    footstepInterval: 0.5,
    floorNoisePenalty: 5,
  },
  abilities: {
    bumpRatio: 0.35,
    bumpCooldownSeconds: 2.5,
    propReach: 0.9,
    scareRadius: 9,
    scareCooldownSeconds: 8,
    tripSeconds: 1.2,
  },
  render: {
    touchMaxResolution: 1.5,
  },
  player: {
    walkSpeed: 2.2,
    runSpeed: 4.2,
    crouchSpeed: 1.2,
    interactDistance: 1.5,
  },
} as const;
