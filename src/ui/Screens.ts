import { SENSITIVITY_RANGE, type Settings } from "../game/Settings";

const FONT = "Georgia,'Times New Roman',serif";
const OVERLAY =
  "position:fixed;z-index:30;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#f3e6ff;text-align:center;user-select:none;-webkit-user-select:none;font-family:" +
  FONT +
  ";";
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

export interface SelectCard {
  readonly name: string;
  readonly blurb: string;
}

export interface SelectHandlers {
  onConfirm(index: number): void;
  onBack(): void;
}

export class Screens {
  private readonly doc: Document;
  private readonly loading: HTMLElement;
  private readonly loadingBar: HTMLElement;
  private readonly menu: HTMLElement;
  private readonly menuStatus: HTMLElement;
  private readonly select: HTMLElement;
  private playButtons: HTMLButtonElement[] = [];
  private selectCards: HTMLButtonElement[] = [];
  private backButton: HTMLButtonElement | null = null;
  private padTarget: HTMLElement | null = null;
  private selectThumbs: HTMLElement[] = [];
  private confirmButton: HTMLButtonElement | null = null;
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

    this.menu = el(doc, "div", OVERLAY + "overflow:auto;justify-content:safe center;" + backdrop);
    this.menuStatus = el(doc, "div", "font:italic 16px " + FONT + ";color:#ffb347;min-height:22px");
    this.select = el(doc, "div", OVERLAY + "background:radial-gradient(ellipse at center,#1d1030 0%,#07040c 100%);z-index:31;overflow:auto;justify-content:flex-start;padding:16px 8px;box-sizing:border-box");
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
    parent.append(this.loading, this.menu, this.select, this.end, this.objective, this.toastBox, this.hintBox);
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
      "Encontre a chave escondida na mansão, destranque a porta da frente e escape sem a bruxa te ouvir.",
    );
    const play = el(doc, "button", BUTTON, "Jogar sozinha(o)");
    play.addEventListener("click", () => handlers.onPlay());
    this.playButtons = [play];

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
      this.playButtons.push(host, join);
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
      this.touch ? "Joystick para andar, arraste para olhar. Agache para ficar mais silenciosa(o). O botão Lampião acende e apaga." : "WASD ou setas: andar. Shift: correr. Ctrl: agachar. E ou Espaço: interagir. F: lampião.",
    );
    const padHelp = el(doc, "div", "", "Controle: analógico esquerdo anda, direito olha, A interage, B agacha, X ou RT corre.");
    if (this.touch) {
      padHelp.style.display = "none";
      doc.defaultView?.addEventListener("gamepadconnected", () => (padHelp.style.display = ""));
    }
    help.append(padHelp);
    const credits = el(doc, "div", "font-size:12px;opacity:.7", "Chapéus: modelos Meshy (meshy.ai), CC BY 4.0, adaptados. ");
    const link = el(doc, "a", "color:#ffb347", "Créditos");
    link.href = "assets/licenses/personagens.txt";
    link.target = "_blank";
    link.rel = "noopener";
    credits.append(link);
    help.append(credits);
    this.menu.replaceChildren(title, sub, play, online, this.menuStatus, config, help);
  }

  buildSelect(cards: readonly SelectCard[], handlers: SelectHandlers, notice = ""): { setSelected(index: number | null): void } {
    const doc = this.doc;
    const title = el(doc, "div", "font:bold 32px " + FONT + ";color:#ffb347;text-shadow:0 0 14px #c4500f", "Escolha seu personagem");
    const warn = el(doc, "div", "font:italic 15px " + FONT + ";color:#ffb347;min-height:18px", notice);
    const row = el(doc, "div", "display:flex;flex-wrap:wrap;gap:12px;justify-content:center;max-width:980px");
    let selected: number | null = null;
    const confirm = el(doc, "button", BUTTON, "Começar");
    const back = el(doc, "button", BUTTON + ";background:#3a2a4a;color:#f3e6ff", "Voltar");
    this.backButton = back;
    this.confirmButton = confirm;
    const refresh = (): void => {
      this.selectCards.forEach((card, i) => {
        const on = i === selected;
        card.style.borderColor = on ? "#ffb347" : "#ffffff22";
        card.style.background = on ? "#3a2418" : "#160d22";
        card.setAttribute("aria-pressed", on ? "true" : "false");
      });
      confirm.disabled = selected === null;
      confirm.style.opacity = selected === null ? "0.4" : "1";
    };
    this.selectCards = [];
    this.selectThumbs = [];
    cards.forEach((info, i) => {
      const card = el(
        doc,
        "button",
        "display:flex;flex-direction:column;align-items:center;gap:6px;width:150px;padding:10px;color:#f3e6ff;border:2px solid #ffffff22;border-radius:10px;cursor:pointer;touch-action:manipulation;font-family:" +
          FONT,
      );
      const thumb = el(doc, "div", "width:120px;height:150px;border-radius:6px;background:#0b0912 center/contain no-repeat;display:flex;align-items:center;justify-content:center;font:bold 40px " + FONT + ";color:#ffb34766", info.name.slice(0, 1));
      card.append(thumb, el(doc, "div", "font:bold 18px " + FONT, info.name), el(doc, "div", "font:13px " + FONT + ";opacity:.85", info.blurb));
      card.addEventListener("click", () => {
        selected = i;
        refresh();
      });
      this.selectCards.push(card);
      this.selectThumbs.push(thumb);
      row.append(card);
    });
    confirm.addEventListener("click", () => {
      if (selected !== null) handlers.onConfirm(selected);
    });
    back.addEventListener("click", () => handlers.onBack());
    const buttons = el(doc, "div", "display:flex;gap:10px;flex-wrap:wrap;justify-content:center");
    buttons.append(back, confirm);
    this.select.replaceChildren(title, warn, row, buttons);
    refresh();
    return {
      setSelected: (index) => {
        selected = index;
        refresh();
      },
    };
  }

  /** Navegação dos menus pelo controle de videogame. */
  padMenu(step: number, turn: number, accept: boolean, back: boolean): void {
    if (!step && !turn && !accept && !back) return;
    const selecting = this.select.style.display === "flex";
    const root = selecting ? this.select : this.menu;
    if (root.style.display !== "flex") return;
    if (back && selecting) {
      this.backButton?.click();
      return;
    }
    const items = [...root.querySelectorAll<HTMLButtonElement | HTMLInputElement>("button, input[type=range]")].filter((item) => !item.disabled);
    if (items.length === 0) return;
    const index = items.indexOf(this.doc.activeElement as HTMLButtonElement);
    let target = items[Math.max(index, 0)]!;
    const slider = target.type === "range" ? (target as HTMLInputElement) : null;
    const move = slider ? step : step || turn;
    if (slider && turn) {
      if (turn > 0) slider.stepUp(2);
      else slider.stepDown(2);
      slider.dispatchEvent(new Event("input"));
    }
    if (move && index >= 0) target = items[(index + move + items.length) % items.length]!;
    this.focusPad(target);
    if (!accept || slider) return;
    target.click();
    if (selecting && this.confirmButton && this.selectCards.includes(target as HTMLButtonElement)) this.focusPad(this.confirmButton);
  }

  private focusPad(target: HTMLElement): void {
    if (this.padTarget) this.padTarget.style.outline = "";
    this.padTarget = target;
    target.style.outline = "3px solid #ffb347";
    target.focus();
  }

  setThumbnails(urls: readonly (string | null)[]): void {
    urls.forEach((url, i) => {
      const thumb = this.selectThumbs[i];
      if (!thumb || !url) return;
      thumb.style.backgroundImage = `url("${url}")`;
      thumb.textContent = "";
    });
  }

  showSelect(visible: boolean): void {
    this.select.style.display = visible ? "flex" : "none";
    if (visible) this.selectCards[0]?.focus();
  }

  /** Libera ou bloqueia os botões que iniciam uma partida. */
  setPlayEnabled(enabled: boolean): void {
    for (const button of this.playButtons) {
      button.disabled = !enabled;
      button.style.opacity = enabled ? "1" : "0.4";
    }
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

  showVictory(visible: boolean, hint: string, overScene = false): void {
    this.end.style.background = overScene
      ? "linear-gradient(to bottom,transparent 58%,#04100ae6 100%)"
      : "radial-gradient(ellipse at center,#0e2a1acc 0%,#04100af0 100%)";
    this.end.style.justifyContent = overScene ? "flex-end" : "center";
    this.end.style.paddingBottom = overScene ? "max(36px,env(safe-area-inset-bottom))" : "0";
    this.end.style.boxSizing = "border-box";
    this.endTitle.textContent = "Você escapou!";
    this.endHint.textContent = hint;
    this.end.style.display = visible ? "flex" : "none";
  }
}
