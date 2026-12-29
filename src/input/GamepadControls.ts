import type { InputAction, InputManager } from "./InputManager";

export interface PadState {
  readonly buttons: readonly { readonly pressed: boolean; readonly value: number }[];
  readonly axes: readonly number[];
}

export type PadSource = () => readonly (PadState | null)[];

/** Leitura de um quadro do controle: câmera, navegação nos menus e se houve uso. */
export interface PadFrame {
  readonly used: boolean;
  readonly look: { readonly x: number; readonly y: number };
  readonly step: number;
  readonly turn: number;
  readonly accept: boolean;
  readonly back: boolean;
}

const DEADZONE = 0.18;
const NAV_TILT = 0.6;

const BUTTON = { a: 0, b: 1, x: 2, y: 3, rt: 7, l3: 10, up: 12, down: 13, left: 14, right: 15 } as const;

const ACTIONS: readonly (readonly [InputAction, readonly number[]])[] = [
  ["interact", [BUTTON.a]],
  ["lantern", [BUTTON.y]],
  ["crouch", [BUTTON.b]],
  ["run", [BUTTON.x, BUTTON.rt, BUTTON.l3]],
];

const IDLE: PadFrame = { used: false, look: { x: 0, y: 0 }, step: 0, turn: 0, accept: false, back: false };

const browserPads: PadSource = () => (typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : []);

const tilt = (value: number | undefined): number => {
  const v = value ?? 0;
  return Math.abs(v) < DEADZONE ? 0 : (Math.sign(v) * (Math.min(Math.abs(v), 1) - DEADZONE)) / (1 - DEADZONE);
};

/** Controle de videogame no mapeamento padrão (A interage, B agacha, Y lampião, X ou RT corre). */
export class GamepadControls {
  private readonly blocked = new Set<number>();
  private held = new Set<string>();

  constructor(
    private readonly input: InputManager,
    private readonly source: PadSource = browserPads,
  ) {}

  poll(playing: boolean): PadFrame {
    const pad = this.source().find((p): p is PadState => p !== null);
    if (!pad) {
      this.release();
      this.held.clear();
      this.blocked.clear();
      return IDLE;
    }
    const down = (i: number): boolean => {
      const button = pad.buttons[i];
      return !!button && (button.pressed || button.value > 0.5);
    };
    const [lx, ly, rx, ry] = [tilt(pad.axes[0]), tilt(pad.axes[1]), tilt(pad.axes[2]), tilt(pad.axes[3])];
    const nav: Record<string, boolean> = {
      up: down(BUTTON.up) || ly < -NAV_TILT,
      down: down(BUTTON.down) || ly > NAV_TILT,
      left: down(BUTTON.left) || lx < -NAV_TILT,
      right: down(BUTTON.right) || lx > NAV_TILT,
      accept: down(BUTTON.a),
      back: down(BUTTON.b),
    };
    const before = this.held;
    this.held = new Set(Object.keys(nav).filter((name) => nav[name]));
    const edge = (name: string): boolean => this.held.has(name) && !before.has(name);

    pad.buttons.forEach((_, i) => {
      if (!down(i)) this.blocked.delete(i);
      else if (!playing) this.blocked.add(i);
    });

    if (playing) this.play(down, lx, ly);
    else this.release();

    return {
      used: pad.buttons.some((_, i) => down(i)) || lx !== 0 || ly !== 0 || rx !== 0 || ry !== 0,
      look: playing ? { x: rx, y: ry } : { x: 0, y: 0 },
      step: playing ? 0 : Number(edge("down")) - Number(edge("up")),
      turn: playing ? 0 : Number(edge("right")) - Number(edge("left")),
      accept: !playing && edge("accept"),
      back: !playing && edge("back"),
    };
  }

  private play(down: (i: number) => boolean, lx: number, ly: number): void {
    const usable = (i: number): boolean => down(i) && !this.blocked.has(i);
    for (const [action, buttons] of ACTIONS) this.input.setVirtualAction(action, buttons.some(usable), "pad");
    const x = Number(usable(BUTTON.right)) - Number(usable(BUTTON.left)) || lx;
    const z = Number(usable(BUTTON.up)) - Number(usable(BUTTON.down)) || -ly;
    this.input.setAnalogMove(x, z, "pad");
  }

  private release(): void {
    for (const [action] of ACTIONS) this.input.setVirtualAction(action, false, "pad");
    this.input.setAnalogMove(0, 0, "pad");
  }
}
