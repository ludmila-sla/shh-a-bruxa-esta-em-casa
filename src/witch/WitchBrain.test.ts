import { describe, expect, it } from "vitest";
import { Config } from "../core/Config";
import type { Cell } from "../world/mansion/Grid";
import type { RoutineStop } from "../world/mansion/Layout";
import { NO_PERCEPTION, WitchBrain, type BrainOutput, type HideCell } from "./WitchBrain";

const stops: RoutineStop[] = [
  { floor: 0, c: 1, r: 1, activity: "pocao", seconds: 2 },
  { floor: 0, c: 6, r: 1, activity: "olhar", seconds: 1 },
  { floor: 1, c: 3, r: 1, activity: "idle", seconds: 1 },
];
const hides: HideCell[] = [
  { id: "armario", cell: { floor: 0, c: 7, r: 2 } },
  { id: "longe", cell: { floor: 0, c: 11, r: 8 } },
];
const measure = (a: Cell, b: Cell): number => (Math.abs(a.c - b.c) + Math.abs(a.r - b.r)) * 2 + Math.abs(a.floor - b.floor) * 8;
const at = (floor: number, c: number, r: number): Cell => ({ floor, c, r });

function run(brain: WitchBrain, seconds: number, self: Cell, arrived: boolean, perception = NO_PERCEPTION, dt = 0.1): BrainOutput {
  let out = brain.update(0, self, arrived, perception);
  for (let t = 0; t < seconds; t += dt) out = brain.update(dt, self, arrived, perception);
  return out;
}

describe("TEST-022 WitchBrain", () => {
  it("patrulha as paradas da rotina em ordem e espera em cada uma", () => {
    const brain = new WitchBrain(stops, hides, measure);
    expect(brain.update(0.1, at(0, 0, 0), false, NO_PERCEPTION).goal).toEqual(at(0, 1, 1));
    const waiting = brain.update(0.1, at(0, 1, 1), true, NO_PERCEPTION);
    expect(waiting.activity).toBe("pocao");
    const moved = run(brain, 2.2, at(0, 1, 1), true);
    expect(moved.goal).toEqual(at(0, 6, 1));
    expect(brain.routineIndex).toBe(1);
  });

  it("ruído audível leva a INVESTIGANDO, depois PROCURANDO, RETORNANDO e PATRULHANDO", () => {
    const brain = new WitchBrain(stops, hides, measure);
    const noise = at(0, 9, 3);
    const out = brain.update(0.1, at(0, 2, 1), false, { ...NO_PERCEPTION, noise });
    expect(out.state).toBe("INVESTIGANDO");
    expect(out.goal).toEqual(noise);
    expect(out.speed).toBe(Config.witch.investigateSpeed);
    const searching = brain.update(0.1, noise, true, NO_PERCEPTION);
    expect(searching.state).toBe("PROCURANDO");
    expect(searching.lookAround).toBe(true);
    const returning = run(brain, Config.witch.searchSeconds + 0.5, noise, false);
    expect(returning.state).toBe("RETORNANDO");
    expect(returning.goal).toEqual(at(0, 6, 1));
    const patrol = brain.update(0.1, at(0, 6, 1), true, NO_PERCEPTION);
    expect(patrol.state).toBe("PATRULHANDO");
  });

  it("ver o jogador leva a PERSEGUINDO na velocidade de perseguição", () => {
    const brain = new WitchBrain(stops, hides, measure);
    const out = brain.update(0.1, at(0, 1, 1), false, { ...NO_PERCEPTION, playerVisible: at(0, 4, 2) });
    expect(out.state).toBe("PERSEGUINDO");
    expect(out.speed).toBe(Config.witch.chaseSpeed);
    expect(out.goal).toEqual(at(0, 4, 2));
  });

  it("perder o jogador de vista leva a PROCURANDO e inspeciona esconderijos próximos", () => {
    const brain = new WitchBrain(stops, hides, measure);
    brain.update(0.1, at(0, 5, 2), false, { ...NO_PERCEPTION, playerVisible: at(0, 6, 2) });
    let out = run(brain, Config.witch.loseSightSeconds + 0.2, at(0, 6, 2), true);
    expect(out.state).toBe("PROCURANDO");
    out = brain.update(0.1, at(0, 6, 2), true, NO_PERCEPTION);
    expect(out.goal).toEqual(hides[0]!.cell);
    expect(out.lookAround).toBe(false);
    const inspected: (string | null)[] = [];
    for (let t = 0; t < Config.witch.inspectSeconds + 0.5; t += 0.1) inspected.push(brain.update(0.1, hides[0]!.cell, true, NO_PERCEPTION).inspect);
    expect(inspected).toContain("armario");
    expect(inspected).not.toContain("longe");
  });

  it("ruído investigado sem perseguição não inspeciona esconderijos", () => {
    const brain = new WitchBrain(stops, hides, measure);
    const noise = at(0, 7, 3);
    brain.update(0.1, at(0, 2, 1), false, { ...NO_PERCEPTION, noise });
    const seen = new Set<string | null>();
    for (let t = 0; t < 8; t += 0.1) seen.add(brain.update(0.1, noise, true, NO_PERCEPTION).inspect);
    expect(seen).toEqual(new Set([null]));
  });

  it("porta aberta e objeto deslocado também geram investigação", () => {
    for (const key of ["doorOpened", "displaced"] as const) {
      const brain = new WitchBrain(stops, hides, measure);
      const cell = at(0, 8, 4);
      const out = brain.update(0.1, at(0, 2, 1), false, { ...NO_PERCEPTION, [key]: cell });
      expect(out.state).toBe("INVESTIGANDO");
      expect(out.goal).toEqual(cell);
    }
  });

  it("TEST-045: só busca no esconderijo quem ela viu entrar", () => {
    const unseen = new WitchBrain(stops, hides, measure);
    unseen.update(0.1, at(0, 5, 2), false, { ...NO_PERCEPTION, playerVisible: at(0, 6, 2) });
    const pulls = new Set<string | null>();
    for (let t = 0; t < 20; t += 0.1) pulls.add(unseen.update(0.1, at(0, 7, 2), true, NO_PERCEPTION).pull);
    expect(pulls).toEqual(new Set([null]));

    const seen = new WitchBrain(stops, hides, measure);
    seen.sawEntering("armario");
    const going = seen.update(0.1, at(0, 5, 2), false, NO_PERCEPTION);
    expect(going.state).toBe("PERSEGUINDO");
    expect(going.goal).toEqual(hides[0]!.cell);
    const pulled: (string | null)[] = [];
    for (let t = 0; t < Config.witch.pullSeconds + 0.5; t += 0.1) pulled.push(seen.update(0.1, hides[0]!.cell, true, NO_PERCEPTION).pull);
    expect(pulled.filter((id) => id !== null)).toEqual(["armario"]);
  });

  it("TEST-045: quem sai do esconderijo ou o reinício fazem ela desistir", () => {
    for (const giveUp of [(b: WitchBrain) => b.forget("armario"), (b: WitchBrain) => b.reset()]) {
      const brain = new WitchBrain(stops, hides, measure);
      brain.sawEntering("armario");
      brain.update(0.1, at(0, 5, 2), false, NO_PERCEPTION);
      giveUp(brain);
      const pulls = new Set<string | null>();
      for (let t = 0; t < 8; t += 0.1) pulls.add(brain.update(0.1, hides[0]!.cell, true, NO_PERCEPTION).pull);
      expect(pulls).toEqual(new Set([null]));
    }
  });

  it("REV-015: ao perseguir quem está visível, larga a mira do esconderijo e depois volta a ele", () => {
    const stand = { x: 1, z: 2 };
    const brain = new WitchBrain(stops, [{ ...hides[0]!, stand, look: stand }], measure);
    brain.sawEntering("armario");
    expect(brain.update(0.1, at(0, 5, 2), false, NO_PERCEPTION).stand).toEqual(stand);
    const chasing = brain.update(0.1, at(0, 5, 2), false, { ...NO_PERCEPTION, playerVisible: at(0, 2, 2) });
    expect(chasing.goal).toEqual(at(0, 2, 2));
    expect(chasing.stand).toBeNull();
    expect(chasing.look).toBeNull();
    const back = brain.update(0.1, at(0, 2, 2), false, NO_PERCEPTION);
    expect(back.goal).toEqual(hides[0]!.cell);
    expect(back.stand).toEqual(stand);
  });

  it("reset volta ao estado inicial", () => {
    const brain = new WitchBrain(stops, hides, measure);
    brain.update(0.1, at(0, 1, 1), false, { ...NO_PERCEPTION, playerVisible: at(0, 4, 2) });
    brain.reset();
    expect(brain.state).toBe("PATRULHANDO");
    expect(brain.routineIndex).toBe(0);
  });
});
