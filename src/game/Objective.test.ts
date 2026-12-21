import { describe, expect, it } from "vitest";
import { Objective } from "./Objective";

describe("Objective", () => {
  it("segue chave, porta, fuga e vitoria", () => {
    const o = new Objective();
    expect(o.stage).toBe("CHAVE");
    expect(o.unlockDoor()).toBe(false);
    expect(o.takeKey()).toBe(true);
    expect(o.stage).toBe("PORTA");
    expect(o.reachExit()).toBe(false);
    expect(o.unlockDoor()).toBe(true);
    expect(o.stage).toBe("FUGA");
    expect(o.reachExit()).toBe(true);
    expect(o.stage).toBe("VENCEU");
  });

  it("nao repete a chave e reinicia", () => {
    const o = new Objective();
    o.takeKey();
    expect(o.takeKey()).toBe(false);
    o.reset();
    expect(o.stage).toBe("CHAVE");
    expect(o.keyTaken).toBe(false);
  });
});
