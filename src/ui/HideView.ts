import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import type { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import { hidePeek } from "../world/mansion/HidePeek";
import type { HideKind, HideSpec } from "../world/mansion/Layout";

const LOOK_LIMIT = 0.7;

const CAPTION: Readonly<Record<HideKind, string>> = {
  armario: "Você está dentro do armário",
  estante: "Você está atrás da estante",
  "atras-movel": "Você está atrás da estante",
  cortina: "Você está atrás da cortina",
  bau: "Você está dentro do baú",
  cama: "Você está embaixo da cama",
};

const PLANKS = "repeating-linear-gradient(90deg,#2e190e 0 5vw,#150a05 5vw 5.3vw,#3b2214 5.3vw 10vw,#150a05 10vw 10.3vw)";
const LID = "repeating-linear-gradient(0deg,#2e190e 0 9vh,#150a05 9vh 9.6vh,#3b2214 9.6vh 18vh,#150a05 18vh 18.6vh)";
const CLOTH = "repeating-linear-gradient(90deg,#3d0a14 0,#6a1424 4vw,#3d0a14 8vw,#25050c 9vw)";
const BED = "repeating-linear-gradient(90deg,#241226 0,#3a1f3c 5vw,#241226 10vw)";
const DARK = "linear-gradient(180deg,#100905,#050302)";

interface Panel {
  readonly box: string;
  readonly paint: string;
}

const sides = (slit: number, paint: string): Panel[] => [
  { box: `left:0;top:0;bottom:0;width:${(100 - slit) / 2}%;box-shadow:inset -18px 0 26px #000d,6px 0 18px #000a;border-right:3px solid #0a0503`, paint },
  { box: `right:0;top:0;bottom:0;width:${(100 - slit) / 2}%;box-shadow:inset 18px 0 26px #000d,-6px 0 18px #000a;border-left:3px solid #0a0503`, paint },
];

const slot = (top: number, height: number, upper: string, lower: string): Panel[] => [
  { box: `left:0;right:0;top:0;height:${top}%;box-shadow:inset 0 -18px 26px #000d,0 8px 20px #000a;border-bottom:4px solid #0a0503`, paint: upper },
  { box: `left:0;right:0;bottom:0;height:${100 - top - height}%;box-shadow:inset 0 18px 26px #000d,0 -8px 20px #000a;border-top:4px solid #0a0503`, paint: lower },
];

const PANELS: Readonly<Record<HideKind, readonly Panel[]>> = {
  armario: sides(20, PLANKS),
  estante: sides(20, PLANKS),
  "atras-movel": [{ box: "left:0;top:0;bottom:0;width:56%;box-shadow:inset -30px 0 40px #000d,14px 0 30px #000a", paint: PLANKS }],
  cortina: sides(18, CLOTH),
  bau: slot(34, 26, LID, PLANKS),
  cama: slot(38, 32, BED, DARK),
};

/** Visão de quem está escondido: câmera na boca do móvel e a moldura dele na frente. */
export class HideView {
  private readonly camera: FreeCamera;
  private readonly overlay: HTMLElement;
  private shown: string | null = null;
  private entryAlpha = 0;
  private baseYaw = 0;

  constructor(
    private readonly scene: Scene,
    private readonly arc: ArcRotateCamera,
    parent: HTMLElement,
  ) {
    this.camera = new FreeCamera("hide-camera", Vector3.Zero(), scene);
    this.camera.inputs.clear();
    this.camera.minZ = 0.05;
    this.camera.fov = 0.95;
    scene.activeCamera = arc;
    this.overlay = parent.ownerDocument.createElement("div");
    this.overlay.id = "hide-view";
    this.overlay.style.cssText = "position:fixed;inset:0;z-index:5;display:none;pointer-events:none;overflow:hidden";
    parent.appendChild(this.overlay);
  }

  sync(spec: HideSpec | null): void {
    if (!spec) {
      this.leave();
      return;
    }
    if (this.shown !== spec.id) this.enter(spec);
    this.arc.update();
    const turn = this.arc.alpha - this.entryAlpha;
    const delta = Math.max(-LOOK_LIMIT, Math.min(LOOK_LIMIT, turn));
    this.arc.alpha = this.entryAlpha + delta;
    this.camera.rotation.y = this.baseYaw - delta;
  }

  private enter(spec: HideSpec): void {
    if (this.shown === null) this.entryAlpha = this.arc.alpha;
    this.shown = spec.id;
    const peek = hidePeek(spec);
    this.camera.position.set(peek.camera.x, peek.camera.y, peek.camera.z);
    this.camera.setTarget(new Vector3(peek.target.x, peek.target.y, peek.target.z));
    this.baseYaw = this.camera.rotation.y;
    this.scene.activeCamera = this.camera;
    this.paint(spec.kind);
  }

  private leave(): void {
    if (this.shown === null) return;
    this.shown = null;
    this.arc.alpha = this.entryAlpha;
    this.scene.activeCamera = this.arc;
    this.overlay.style.display = "none";
  }

  private paint(kind: HideKind): void {
    const doc = this.overlay.ownerDocument;
    const panels = PANELS[kind].map((panel) => {
      const node = doc.createElement("div");
      node.style.cssText = `position:absolute;${panel.box};background:${panel.paint};`;
      return node;
    });
    const caption = doc.createElement("div");
    caption.textContent = CAPTION[kind];
    caption.style.cssText =
      "position:absolute;left:50%;top:14%;transform:translateX(-50%);white-space:nowrap;padding:5px 14px;color:#ffe9b8;background:#0b0912cc;border-radius:16px;font:italic 17px Georgia,serif;";
    this.overlay.replaceChildren(...panels, caption);
    this.overlay.style.display = "block";
  }
}
