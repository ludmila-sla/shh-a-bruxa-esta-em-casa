import { SENSITIVITY_RANGE, type Settings } from "../game/Settings";

const FONT = "Georgia,'Times New Roman',serif";
const OVERLAY =
  "position:fixed;z-index:30;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#f3e6ff;text-align:center;user-select:none;-webkit-user-select:none;font-family:" +
  FONT;
const BUTTON =
  "padding:12px 28px;font:bold 20px " + FONT + ";color:#1a0a10;background:#ffb347;border:0;border-radius:8px;cursor:pointer;touch-action:manipulation;min-width:220px";

export interface MenuHandlers {
  onPlay(): void;
  onHost?(): void;
  onJoin?(code: string): void;
  onSettings(next: Settings): void;
}

function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, css = "", text = ""): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (css) node.style.cssText = css;
  if (text) node.textContent = text;
  return node;
}

export class Screens {
  private readonly doc: Document;
  private readonly loading: HTMLElement;
  private readonly loadingBar: HTMLElement;
  private readonly menu: HTMLElement;
  private readonly menuStatus: HTMLElement;
  private readonly end: HTMLElement;
  private readonly endTitle: HTMLElement;
  private readonly endHint: HTMLElement;
  private readonly objective: HTMLElement;
  private readonly toastBox: HTMLElement;
  private readonly hintBox: HTMLElement;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    parent: HTMLElement,
    private readonly touch: boolean,
  ) {
    const doc = parent.ownerDocument;
    this.doc = doc;
    const backdrop = "background:radial-gradient(ellipse at center,#1d1030f2 0%,#07040cfa 100%);";

    this.loading = el(doc, "div", OVERLAY + backdrop + "display:flex");
    this.loading.append(el(doc, "div", "font:bold 28px " + FONT, "Preparando a mansão..."));
    const track = el(doc, "div", "width:260px;height:10px;background:#2a1a3a;border-radius:5px;overflow:hidden");
    this.loadingBar = el(doc, "div", "height:100%;width:0;background:#ffb347");
    track.append(this.loadingBar);
    this.loading.append(track);

    this.menu = el(doc, "div", OVERLAY + backdrop);
    this.menuStatus = el(doc, "div", "font:italic 16px " + FONT + ";color:#ffb347;min-height:22px");
    this.end = el(doc, "div", OVERLAY + "background:radial-gradient(ellipse at center,#0e2a1acc 0%,#04100af0 100%);pointer-events:none");
    this.endTitle = el(doc, "div", "font:bold 44px " + FONT + ";text-shadow:0 0 18px #3cc878");
    this.endHint = el(doc, "div", "font:italic 20px " + FONT + ";color:#ffb347");
    this.end.append(this.endTitle, this.endHint);

    this.objective = el(
      doc,
      "div",
      "position:fixed;z-index:10;top:8px;right:8px;max-width:46vw;padding:6px 10px;color:#ffe9b8;background:#0b0912bb;border:1px solid #ffb34766;border-radius:6px;font:bold 14px " +
        FONT +
        ";pointer-events:none;display:none",
    );
    this.toastBox = el(
      doc,
      "div",
      "position:fixed;z-index:12;left:50%;bottom:18%;transform:translateX(-50%);padding:8px 16px;color:#fff3d6;background:#120a1ccc;border-radius:18px;font:italic 18px " +
        FONT +
        ";pointer-events:none;display:none;text-align:center;max-width:80vw",
    );
    this.hintBox = el(
      doc,
      "div",
      "position:fixed;z-index:11;left:50%;bottom:8%;transform:translateX(-50%);padding:6px 14px;color:#ffe9b8;background:#0b0912cc;border:1px solid #ffb34788;border-radius:6px;font:bold 16px " +
        FONT +
        ";pointer-events:none;display:none",
    );
    parent.append(this.loading, this.menu, this.end, this.objective, this.toastBox, this.hintBox);
  }

  setLoading(loaded: number, total: number): void {
    this.loadingBar.style.width = `${total > 0 ? Math.round((loaded / total) * 100) : 0}%`;
  }

  hideLoading(): void {
    this.loading.style.display = "none";
  }

  buildMenu(settings: Settings, handlers: MenuHandlers): void {
    const doc = this.doc;
    const title = el(doc, "div", "font:bold 46px " + FONT + ";color:#ffb347;text-shadow:0 0 18px #c4500f;padding:0 12px", "shhh, a bruxa está em casa");
    const sub = el(
      doc,
      "div",
      "font:italic 18px " + FONT + ";max-width:480px;padding:0 12px",
      "Encontre a chave no sótão, destranque a porta da frente e escape sem a bruxa te ouvir.",
    );
    const play = el(doc, "button", BUTTON, "Jogar sozinha(o)");
    play.addEventListener("click", () => handlers.onPlay());

    const online = el(doc, "div", "display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center");
    if (handlers.onHost && handlers.onJoin) {
      const host = el(doc, "button", BUTTON, "Criar sala");
      host.addEventListener("click", () => handlers.onHost?.());
      const code = el(doc, "input", "padding:10px;font:18px monospace;width:120px;text-transform:uppercase;text-align:center");
      code.maxLength = 6;
      code.placeholder = "CÓDIGO";
      const join = el(doc, "button", BUTTON, "Entrar na sala");
      join.addEventListener("click", () => handlers.onJoin?.(code.value));
      online.append(host, code, join);
    }

    let current = settings;
    const slider = (label: string, min: number, max: number, value: number, set: (v: number) => Settings): HTMLElement => {
      const row = el(doc, "label", "display:flex;gap:10px;align-items:center;font:16px " + FONT);
      const input = el(doc, "input");
      input.type = "range";
      input.min = String(min);
      input.max = String(max);
      input.step = "0.05";
      input.value = String(value);
      input.addEventListener("input", () => {
        current = set(Number(input.value));
        handlers.onSettings(current);
      });
      row.append(el(doc, "span", "min-width:110px;text-align:right", label), input);
      return row;
    };
    const config = el(doc, "div", "display:flex;flex-direction:column;gap:6px");
    config.append(
      slider("Volume", 0, 1, settings.volume, (v) => ({ ...current, volume: v })),
      slider("Sensibilidade", SENSITIVITY_RANGE.min, SENSITIVITY_RANGE.max, settings.sensitivity, (v) => ({ ...current, sensitivity: v })),
    );
    const help = el(
      doc,
      "div",
      "font:14px " + FONT + ";opacity:.8;max-width:520px;padding:0 12px",
      this.touch ? "Joystick para andar, arraste para olhar. Agache para ficar mais silenciosa(o)." : "WASD ou setas: andar. Shift: correr. Ctrl: agachar. E ou Espaço: interagir.",
    );
    this.menu.replaceChildren(title, sub, play, online, this.menuStatus, config, help);
  }

  setMenuStatus(text: string): void {
    this.menuStatus.textContent = text;
  }

  showMenu(visible: boolean): void {
    this.menu.style.display = visible ? "flex" : "none";
  }

  setObjective(text: string | null): void {
    this.objective.style.display = text ? "block" : "none";
    if (text) this.objective.textContent = text;
  }

  setHint(text: string): void {
    this.hintBox.style.display = text ? "block" : "none";
    if (text) this.hintBox.textContent = text;
  }

  toast(text: string, seconds = 3.2): void {
    this.toastBox.textContent = text;
    this.toastBox.style.display = "block";
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastBox.style.display = "none";
    }, seconds * 1000);
  }

  showVictory(visible: boolean, hint: string): void {
    this.endTitle.textContent = "Você escapou!";
    this.endHint.textContent = hint;
    this.end.style.display = visible ? "flex" : "none";
  }
}
