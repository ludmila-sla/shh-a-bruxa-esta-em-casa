import { describe, expect, it } from "vitest";
import { DEFAULT_SCHEDULE, EVENT_CUE, EVENT_TEXT, EventScheduler } from "./Events";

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

describe("TEST-059: sustos", () => {
  it("acontecem a cada 12 a 28 segundos", () => {
    expect(DEFAULT_SCHEDULE).toEqual({ minInterval: 12, maxInterval: 28 });
    const late = new EventScheduler(() => 0.999);
    expect(late.poll(11.9, all)).toBeNull();
    expect(late.poll(28, all)).not.toBeNull();
  });

  it("todo susto sem ação própria tem som", () => {
    for (const id of Object.keys(EVENT_TEXT)) {
      if (id !== "porta" && id !== "quadro") expect(EVENT_CUE).toHaveProperty(id);
    }
  });
});
