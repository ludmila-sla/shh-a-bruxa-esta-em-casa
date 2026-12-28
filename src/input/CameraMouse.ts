import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import type { ArcRotateCameraPointersInput } from "@babylonjs/core/Cameras/Inputs/arcRotateCameraPointersInput";

const RIGHT_BUTTON = 2;

/** A câmera só gira arrastando com o botão direito (por padrão o Babylon usa esse botão para pan). */
export function rotateWithRightButton(camera: ArcRotateCamera): void {
  const pointers = camera.inputs.attached["pointers"] as ArcRotateCameraPointersInput;
  pointers.buttons = [RIGHT_BUTTON];
  const map = camera.movement.input;
  map.inputMap = [
    { source: "pointer", button: RIGHT_BUTTON, interaction: "rotate" },
    ...map.inputMap.filter((entry) => entry.source !== "pointer"),
  ];
}
