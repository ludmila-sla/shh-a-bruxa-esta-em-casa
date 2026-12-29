import type { NoiseEvent } from "../world/NoiseSystem";

export function formatNoise(event: NoiseEvent, now: number): string {
  const age = Math.max(0, now - event.time).toFixed(1);
  const { x, z } = event.position;
  return `${event.source} [${event.origin}] int ${event.intensity} em (${x.toFixed(1)}, ${z.toFixed(1)}) há ${age}s`;
}

export class DebugHud {
  private readonly element: HTMLElement;

  constructor(parent: HTMLElement, hidden = false) {
    this.element = parent.ownerDocument.createElement("pre");
    if (hidden) this.element.hidden = true;
    this.element.style.cssText =
      "position:fixed;top:8px;left:8px;margin:0;padding:6px 8px;color:#e8c98a;background:#0b0912aa;font:12px monospace;pointer-events:none;white-space:pre";
    parent.appendChild(this.element);
  }

  render(noises: readonly NoiseEvent[], now: number, hint: string): void {
    const lines = noises.map((event) => formatNoise(event, now));
    this.element.textContent = [hint, "ruídos:", ...(lines.length ? lines : ["(nenhum)"])].join("\n");
  }
}

export class CaptureScreen {
  private readonly element: HTMLElement;

  private readonly touch: boolean;

  private readonly hint: HTMLElement;

  constructor(parent: HTMLElement, options: { touch?: boolean; onTap?: () => void } = {}) {
    this.touch = options.touch ?? false;
    this.element = parent.ownerDocument.createElement("div");
    this.element.style.cssText =
      "position:fixed;z-index:20;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#f3e6ff;background:radial-gradient(ellipse at center,#2a0612cc 0%,#12030af0 100%);text-shadow:0 0 18px #c8203c,0 2px 2px #000;font:bold 40px Georgia,'Times New Roman',serif;letter-spacing:2px;text-align:center;pointer-events:none;user-select:none;-webkit-user-select:none";
    const title = parent.ownerDocument.createElement("div");
    title.textContent = "A bruxa te pegou!";
    const hint = parent.ownerDocument.createElement("div");
    this.hint = hint;
    hint.style.cssText = "font:italic 20px Georgia,serif;color:#ffb347;text-shadow:0 0 8px #c4500f";
    this.element.append(title, hint);
    this.setPad(false);
    if (this.touch && options.onTap) {
      this.element.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        options.onTap?.();
      });
    }
    parent.appendChild(this.element);
  }

  setPad(pad: boolean): void {
    this.hint.textContent = pad ? "Aperte A para tentar de novo" : this.touch ? "Toque para tentar de novo" : "Pressione E ou Espaço para tentar de novo";
  }

  setVisible(visible: boolean): void {
    this.element.style.display = visible ? "flex" : "none";
    this.element.style.pointerEvents = visible && this.touch ? "auto" : "none";
  }
}
