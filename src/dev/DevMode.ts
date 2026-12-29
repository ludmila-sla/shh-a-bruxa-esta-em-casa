export interface DevHooks {
  disableWitch(): void;
  takeKey(): void;
  showOutside(): void;
  isSolo(): boolean;
}

export function installDevMode(hooks: DevHooks, doc: Document = document): void {
  hooks.disableWitch();
  const badge = doc.createElement("div");
  badge.id = "dev-badge";
  badge.textContent = "MODO DEV: bruxa desligada | K pega a chave | V mostra o lado de fora";
  badge.style.cssText =
    "position:fixed;z-index:40;left:6px;bottom:6px;padding:3px 10px;background:#000c;color:#7dffb0;font:12px monospace;border-radius:6px;pointer-events:none;max-width:40vw;";
  doc.body.append(badge);
  doc.defaultView?.addEventListener("keydown", (event) => {
    if (event.repeat || !hooks.isSolo() || event.target instanceof HTMLInputElement) return;
    if (event.code === "KeyK") hooks.takeKey();
    if (event.code === "KeyV") hooks.showOutside();
  });
}
