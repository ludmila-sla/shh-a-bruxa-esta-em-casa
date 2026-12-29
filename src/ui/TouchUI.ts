import type { InputAction, InputManager } from "../input/InputManager";
import { VirtualJoystick } from "../input/TouchControls";

export function isTouchDevice(win: Window = window): boolean {
  return win.matchMedia("(pointer: coarse)").matches || win.navigator.maxTouchPoints > 0;
}

function capturePointer(element: HTMLElement, pointerId: number): void {
  try {
    element.setPointerCapture(pointerId);
  } catch {
    return;
  }
}

export interface TouchUIOptions {
  readonly onCameraDrag: (dx: number, dy: number) => void;
}

const BUTTON_CSS =
  "position:absolute;min-width:64px;height:64px;padding:0 12px;border-radius:32px;border:2px solid #c9a24acc;background:#4a0f1fcc;color:#ffe9b8;font:bold 15px Georgia,serif;box-shadow:0 0 10px #000a;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none";

export class TouchUI {
  private readonly root: HTMLElement;
  private readonly joystick = new VirtualJoystick();
  private readonly base: HTMLElement;
  private readonly knob: HTMLElement;
  private readonly interactButton: HTMLElement;
  private joystickPointer: number | undefined;
  private cameraPointer: number | undefined;
  private lastCamera = { x: 0, y: 0 };
  private readonly heldButtons = new Map<number, InputAction>();

  constructor(
    parent: HTMLElement,
    private readonly input: InputManager,
    private readonly options: TouchUIOptions,
  ) {
    const doc = parent.ownerDocument;
    this.root = doc.createElement("div");
    this.root.style.cssText =
      "position:fixed;inset:0;z-index:10;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none";
    this.root.addEventListener("contextmenu", (event) => event.preventDefault());

    const leftZone = this.zone(doc, "left:0;top:0;width:45%;height:100%");
    const rightZone = this.zone(doc, "right:0;top:0;width:55%;height:100%");

    this.base = doc.createElement("div");
    this.base.style.cssText =
      "position:fixed;display:none;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:2px solid #c9a24a80;background:#2a0f1a55;pointer-events:none";
    this.knob = doc.createElement("div");
    this.knob.style.cssText =
      "position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#c9a24aaa";
    this.base.appendChild(this.knob);

    this.interactButton = this.button(doc, "Interagir", "interact", "right:24px;bottom:calc(24px + env(safe-area-inset-bottom))");
    const runButton = this.button(doc, "Correr", "run", "right:112px;bottom:calc(24px + env(safe-area-inset-bottom))");
    const crouchButton = this.button(doc, "Agachar", "crouch", "right:24px;bottom:calc(104px + env(safe-area-inset-bottom))");

    const lanternButton = this.button(doc, "Lampião", "lantern", "right:112px;bottom:calc(104px + env(safe-area-inset-bottom))");

    leftZone.addEventListener("pointerdown", this.onJoystickDown);
    leftZone.addEventListener("pointermove", this.onJoystickMove);
    leftZone.addEventListener("pointerup", this.onJoystickEnd);
    leftZone.addEventListener("pointercancel", this.onJoystickEnd);
    rightZone.addEventListener("pointerdown", this.onCameraDown);
    rightZone.addEventListener("pointermove", this.onCameraMove);
    rightZone.addEventListener("pointerup", this.onCameraEnd);
    rightZone.addEventListener("pointercancel", this.onCameraEnd);

    this.root.append(leftZone, rightZone, this.base, this.interactButton, runButton, crouchButton, lanternButton);
    parent.appendChild(this.root);

    const win = doc.defaultView;
    win?.addEventListener("blur", this.reset);
    doc.addEventListener("visibilitychange", () => {
      if (doc.hidden) this.reset();
    });
  }

  setInteractLabel(label: string): void {
    const text = label || "Interagir";
    if (this.interactButton.textContent !== text) this.interactButton.textContent = text;
  }

  setVisible(visible: boolean): void {
    this.root.style.display = visible ? "block" : "none";
    if (!visible) this.reset();
  }

  readonly reset = (): void => {
    this.joystickPointer = undefined;
    this.cameraPointer = undefined;
    this.joystick.end();
    this.base.style.display = "none";
    this.input.setAnalogMove(0, 0);
    for (const action of new Set(this.heldButtons.values())) this.input.setVirtualAction(action, false);
    this.heldButtons.clear();
  };

  private zone(doc: Document, geometry: string): HTMLElement {
    const element = doc.createElement("div");
    element.style.cssText = `position:absolute;${geometry};pointer-events:auto;touch-action:none`;
    return element;
  }

  private button(doc: Document, label: string, action: InputAction, position: string): HTMLElement {
    const element = doc.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.style.cssText = `${BUTTON_CSS};${position}`;
    element.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      capturePointer(element, event.pointerId);
      this.heldButtons.set(event.pointerId, action);
      this.input.setVirtualAction(action, true);
    });
    const release = (event: PointerEvent): void => {
      if (this.heldButtons.get(event.pointerId) !== action) return;
      this.heldButtons.delete(event.pointerId);
      const stillHeld = [...this.heldButtons.values()].includes(action);
      if (!stillHeld) this.input.setVirtualAction(action, false);
    };
    element.addEventListener("pointerup", release);
    element.addEventListener("pointercancel", release);
    element.addEventListener("contextmenu", (event) => event.preventDefault());
    return element;
  }

  private readonly onJoystickDown = (event: PointerEvent): void => {
    if (this.joystickPointer !== undefined) return;
    event.preventDefault();
    capturePointer(event.currentTarget as HTMLElement, event.pointerId);
    this.joystickPointer = event.pointerId;
    this.joystick.begin({ x: event.clientX, y: event.clientY });
    this.base.style.display = "block";
    this.base.style.left = `${event.clientX}px`;
    this.base.style.top = `${event.clientY}px`;
    this.knob.style.transform = "translate(0,0)";
  };

  private readonly onJoystickMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.joystickPointer) return;
    const center = this.joystick.center;
    if (!center) return;
    const axes = this.joystick.move({ x: event.clientX, y: event.clientY });
    this.input.setAnalogMove(axes.x, axes.z);
    const dx = event.clientX - center.x;
    const dy = event.clientY - center.y;
    const distance = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(distance, 56);
    this.knob.style.transform = `translate(${(dx / distance) * clamped}px,${(dy / distance) * clamped}px)`;
  };

  private readonly onJoystickEnd = (event: PointerEvent): void => {
    if (event.pointerId !== this.joystickPointer) return;
    this.joystickPointer = undefined;
    this.joystick.end();
    this.input.setAnalogMove(0, 0);
    this.base.style.display = "none";
  };

  private readonly onCameraDown = (event: PointerEvent): void => {
    if (this.cameraPointer !== undefined) return;
    event.preventDefault();
    capturePointer(event.currentTarget as HTMLElement, event.pointerId);
    this.cameraPointer = event.pointerId;
    this.lastCamera = { x: event.clientX, y: event.clientY };
  };

  private readonly onCameraMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.cameraPointer) return;
    const dx = event.clientX - this.lastCamera.x;
    const dy = event.clientY - this.lastCamera.y;
    this.lastCamera = { x: event.clientX, y: event.clientY };
    this.options.onCameraDrag(dx, dy);
  };

  private readonly onCameraEnd = (event: PointerEvent): void => {
    if (event.pointerId === this.cameraPointer) this.cameraPointer = undefined;
  };
}
