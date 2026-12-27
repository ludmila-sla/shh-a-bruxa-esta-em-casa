import { describe, expect, it } from "vitest";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import type { ArcRotateCameraPointersInput } from "@babylonjs/core/Cameras/Inputs/arcRotateCameraPointersInput";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { rotateWithRightButton } from "./CameraMouse";

describe("rotateWithRightButton", () => {
  const camera = new ArcRotateCamera("c", 0, 1, 5, Vector3.Zero(), new Scene(new NullEngine()));
  rotateWithRightButton(camera);
  const resolve = (button: number, ctrl = false) =>
    camera.movement.input.resolveInteraction("pointer", { button, modifiers: { ctrl } })?.interaction;

  it("gira com o botão direito, mesmo agachado (Ctrl)", () => {
    expect(resolve(2)).toBe("rotate");
    expect(resolve(2, true)).toBe("rotate");
  });

  it("ignora os outros botões", () => {
    expect((camera.inputs.attached["pointers"] as ArcRotateCameraPointersInput).buttons).toEqual([2]);
    expect(resolve(0)).toBeUndefined();
  });
});
