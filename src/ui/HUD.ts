import type { NoiseEvent } from "../world/NoiseSystem";

export function formatNoise(event: NoiseEvent, now: number): string {
  const age = Math.max(0, now - event.time).toFixed(1);
  const { x, z } = event.position;
  return `${event.source} [${event.origin}] int ${event.intensity} em (${x.toFixed(1)}, ${z.toFixed(1)}) há ${age}s`;
}

export class DebugHud {
  private readonly element: HTMLElement;

  constructor(parent: HTMLElement) {
    this.element = parent.ownerDocument.createElement("pre");
    this.element.style.cssText =
      "position:fixed;top:8px;left:8px;margin:0;padding:6px 8px;color:#d8cfe8;background:#0b0912aa;font:12px monospace;pointer-events:none;white-space:pre";
    parent.appendChild(this.element);
  }

  render(noises: readonly NoiseEvent[], now: number, hint: string): void {
    const lines = noises.map((event) => formatNoise(event, now));
    this.element.textContent = [hint, "ruídos:", ...(lines.length ? lines : ["(nenhum)"])].join("\n");
  }
}

export class CaptureScreen {
  private readonly element: HTMLElement;

  constructor(parent: HTMLElement) {
    this.element = parent.ownerDocument.createElement("div");
    this.element.style.cssText =
      "position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#f3e6ff;background:#1a0510dd;font:bold 36px sans-serif;text-align:center;pointer-events:none";
    const title = parent.ownerDocument.createElement("div");
    title.textContent = "A bruxa te pegou!";
    const hint = parent.ownerDocument.createElement("div");
    hint.style.cssText = "font:18px sans-serif";
    hint.textContent = "Pressione E ou Espaço para tentar de novo";
    this.element.append(title, hint);
    parent.appendChild(this.element);
  }

  setVisible(visible: boolean): void {
    this.element.style.display = visible ? "flex" : "none";
  }
}
