import { Game } from "./core/Game";
import { InputManager } from "./input/InputManager";
import { isTouchDevice } from "./ui/TouchUI";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const input = new InputManager();
input.attach(window);

if (import.meta.env.DEV) {
  input.onChange((action, active) => console.debug(`[input] ${action}: ${active ? "on" : "off"}`));
}

void new Game(canvas, input, isTouchDevice()).start();
