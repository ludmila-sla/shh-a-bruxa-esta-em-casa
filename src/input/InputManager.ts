export type InputAction =
  | "moveForward"
  | "moveBackward"
  | "moveLeft"
  | "moveRight"
  | "run"
  | "crouch"
  | "interact"
  | "lantern";

export const ALL_ACTIONS: readonly InputAction[] = [
  "moveForward",
  "moveBackward",
  "moveLeft",
  "moveRight",
  "run",
  "crouch",
  "interact",
  "lantern",
];

export type KeyMap = Readonly<Record<string, InputAction>>;

export const DEFAULT_KEY_MAP: KeyMap = {
  KeyW: "moveForward",
  ArrowUp: "moveForward",
  KeyS: "moveBackward",
  ArrowDown: "moveBackward",
  KeyA: "moveLeft",
  ArrowLeft: "moveLeft",
  KeyD: "moveRight",
  ArrowRight: "moveRight",
  ShiftLeft: "run",
  ShiftRight: "run",
  ControlLeft: "crouch",
  KeyC: "crouch",
  KeyE: "interact",
  Space: "interact",
  KeyF: "lantern",
};

export type ActionState = Readonly<Record<InputAction, boolean>>;

export interface MoveAxes {
  readonly x: number;
  readonly z: number;
}

export interface KeyTarget {
  addEventListener(type: "keydown" | "keyup" | "blur", listener: (event: KeyEventLike) => void): void;
  removeEventListener(type: "keydown" | "keyup" | "blur", listener: (event: KeyEventLike) => void): void;
}

export interface KeyEventLike {
  readonly code: string;
  readonly repeat?: boolean;
  preventDefault?(): void;
}

export type ActionListener = (action: InputAction, active: boolean) => void;

export type VirtualSource = "touch" | "pad";

export function actionForKey(code: string, keyMap: KeyMap = DEFAULT_KEY_MAP): InputAction | undefined {
  return Object.prototype.hasOwnProperty.call(keyMap, code) ? keyMap[code] : undefined;
}

export class InputManager {
  private readonly heldKeys = new Set<string>();
  private readonly virtualActions = { touch: new Set<InputAction>(), pad: new Set<InputAction>() };
  private readonly analog = new Map<VirtualSource, MoveAxes>();
  private readonly pressedThisFrame = new Set<InputAction>();
  private readonly listeners = new Set<ActionListener>();
  private attachedTarget: KeyTarget | undefined;

  constructor(private readonly keyMap: KeyMap = DEFAULT_KEY_MAP) {}

  attach(target: KeyTarget): void {
    this.detach();
    this.attachedTarget = target;
    target.addEventListener("keydown", this.onKeyDown);
    target.addEventListener("keyup", this.onKeyUp);
    target.addEventListener("blur", this.onBlur);
  }

  detach(): void {
    const target = this.attachedTarget;
    if (!target) return;
    target.removeEventListener("keydown", this.onKeyDown);
    target.removeEventListener("keyup", this.onKeyUp);
    target.removeEventListener("blur", this.onBlur);
    this.attachedTarget = undefined;
    this.releaseAll();
  }

  onChange(listener: ActionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  setVirtualAction(action: InputAction, active: boolean, source: VirtualSource = "touch"): void {
    const wasActive = this.isActive(action);
    if (active) this.virtualActions[source].add(action);
    else this.virtualActions[source].delete(action);
    const nowActive = this.isActive(action);
    if (nowActive === wasActive) return;
    if (nowActive) this.pressedThisFrame.add(action);
    this.emit(action, nowActive);
  }

  setAnalogMove(x: number, z: number, source: VirtualSource = "touch"): void {
    const length = Math.hypot(x, z);
    if (!Number.isFinite(length) || length === 0) {
      this.analog.delete(source);
      return;
    }
    const scale = length > 1 ? 1 / length : 1;
    this.analog.set(source, { x: x * scale, z: z * scale });
  }

  isActive(action: InputAction): boolean {
    if (this.virtualActions.touch.has(action) || this.virtualActions.pad.has(action)) return true;
    for (const code of this.heldKeys) {
      if (actionForKey(code, this.keyMap) === action) return true;
    }
    return false;
  }

  wasPressed(action: InputAction): boolean {
    return this.pressedThisFrame.has(action);
  }

  endFrame(): void {
    this.pressedThisFrame.clear();
  }

  getState(): ActionState {
    const state = {} as Record<InputAction, boolean>;
    for (const action of ALL_ACTIONS) state[action] = this.isActive(action);
    return state;
  }

  getMoveAxes(): MoveAxes {
    let best = computeMoveAxes(this.getState());
    for (const analog of this.analog.values()) {
      if (Math.hypot(analog.x, analog.z) >= Math.hypot(best.x, best.z)) best = analog;
    }
    return best;
  }

  private readonly onKeyDown = (event: KeyEventLike): void => {
    const action = actionForKey(event.code, this.keyMap);
    if (!action) return;
    event.preventDefault?.();
    if (this.heldKeys.has(event.code)) return;
    const wasActive = this.isActive(action);
    this.heldKeys.add(event.code);
    if (!wasActive) {
      this.pressedThisFrame.add(action);
      this.emit(action, true);
    }
  };

  private readonly onKeyUp = (event: KeyEventLike): void => {
    if (event.code === "MetaLeft" || event.code === "MetaRight") {
      this.releaseAll();
      return;
    }
    const action = actionForKey(event.code, this.keyMap);
    if (!action || !this.heldKeys.delete(event.code)) return;
    if (!this.isActive(action)) this.emit(action, false);
  };

  private readonly onBlur = (): void => {
    this.releaseAll();
  };

  private releaseAll(): void {
    const active = ALL_ACTIONS.filter((action) => this.isActive(action));
    this.heldKeys.clear();
    this.virtualActions.touch.clear();
    this.virtualActions.pad.clear();
    this.analog.clear();
    for (const action of active) this.emit(action, false);
  }

  private emit(action: InputAction, active: boolean): void {
    for (const listener of this.listeners) listener(action, active);
  }
}

export function computeMoveAxes(state: ActionState): MoveAxes {
  const x = (state.moveRight ? 1 : 0) - (state.moveLeft ? 1 : 0);
  const z = (state.moveForward ? 1 : 0) - (state.moveBackward ? 1 : 0);
  if (x !== 0 && z !== 0) {
    const inverseLength = Math.SQRT1_2;
    return { x: x * inverseLength, z: z * inverseLength };
  }
  return { x, z };
}
