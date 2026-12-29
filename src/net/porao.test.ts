import { describe, expect, it } from "vitest";
import { parseGameMessage } from "./protocol";

const state = { t: "state", from: "a", x: 1, z: 1, yaw: 0, mv: 0, hid: 0, ap: 0, lt: 0 };

describe("TEST-043 rede: porão", () => {
  it("aceita posições no porão e recusa abaixo dele", () => {
    expect(parseGameMessage({ ...state, y: -2.55 })).not.toBeNull();
    expect(parseGameMessage({ ...state, y: -9 })).toBeNull();
  });
});
