import { describe, expect, it } from "vitest";
import { EventScheduler } from "./Events";

const all = ["gato", "quadro", "rato", "porta", "tropeco"] as const;

describe("EventScheduler", () => {
  it("respeita o intervalo minimo", () => {
    const s = new EventScheduler(() => 0, { minInterval: 20, maxInterval: 40 });
    expect(s.poll(10, all)).toBeNull();
    expect(s.poll(20, all)).not.toBeNull();
    expect(s.poll(30, all)).toBeNull();
    expect(s.poll(40, all)).not.toBeNull();
  });

  it("nao repete o evento anterior em sequencia", () => {
    const s = new EventScheduler(() => 0, { minInterval: 1, maxInterval: 1 });
    const first = s.poll(1, all);
    const second = s.poll(2, all);
    expect(second).not.toBe(first);
  });

  it("sem eventos disponiveis nao dispara", () => {
    const s = new EventScheduler(() => 0, { minInterval: 1, maxInterval: 1 });
    expect(s.poll(5, [])).toBeNull();
  });
});
