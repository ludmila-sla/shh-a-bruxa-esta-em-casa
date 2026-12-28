import { describe, expect, it } from "vitest";
import { NEUTRAL_POSE, selectClip, stepWeights } from "./Animation";

describe("selectClip", () => {
  it("parado usa Idle", () => expect(selectClip(NEUTRAL_POSE)).toBe("Idle"));
  it("andar, correr e agachar usam clipes distintos", () => {
    expect(selectClip({ ...NEUTRAL_POSE, moving: true })).toBe("Walking_A");
    expect(selectClip({ ...NEUTRAL_POSE, moving: true, running: true })).toBe("Running_A");
    expect(selectClip({ ...NEUTRAL_POSE, moving: true, crouching: true })).toBe("Walking_C");
  });
  it("agachado parado usa o clipe de agachado parado", () => expect(selectClip({ ...NEUTRAL_POSE, crouching: true })).toBe("Crouch_Idle"));
  it("captura e vitoria tem prioridade", () => {
    expect(selectClip({ ...NEUTRAL_POSE, moving: true, captured: true })).toBe("Death_A");
    expect(selectClip({ ...NEUTRAL_POSE, celebrating: true, moving: true })).toBe("Cheer");
  });
  it("atividade da bruxa parada", () => {
    expect(selectClip({ ...NEUTRAL_POSE, activity: "pocao" })).toBe("Spellcasting");
    expect(selectClip({ ...NEUTRAL_POSE, activity: "olhar" })).toBe("Interact");
  });
  it("reacao pontual vence o movimento", () => {
    expect(selectClip({ ...NEUTRAL_POSE, moving: true, reaction: "Hit_A" })).toBe("Hit_A");
  });
});

describe("stepWeights", () => {
  it("converge para o alvo e soma 1", () => {
    let w: Record<string, number> = { Idle: 1, Walking_A: 0 };
    for (let i = 0; i < 40; i++) w = stepWeights(w, "Walking_A", 0.05, 8);
    expect(w.Walking_A).toBeGreaterThan(0.95);
    expect(w.Idle! + w.Walking_A!).toBeCloseTo(1, 5);
  });
  it("mistura gradual no primeiro passo", () => {
    const w = stepWeights({ Idle: 1, Walking_A: 0 }, "Walking_A", 0.05, 8);
    expect(w.Walking_A).toBeGreaterThan(0);
    expect(w.Walking_A).toBeLessThan(0.6);
  });
});
