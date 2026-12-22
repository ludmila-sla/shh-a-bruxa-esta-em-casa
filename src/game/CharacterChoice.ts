import { APPEARANCES } from "../art/Appearance";
import type { KeyValueStore } from "./Settings";

const KEY = "shhh.character.v1";

export function validChoice(value: unknown, count: number = APPEARANCES.length): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < count ? value : null;
}

export function loadChoice(store: KeyValueStore | null, count: number = APPEARANCES.length): number | null {
  try {
    const text = store?.getItem(KEY);
    return text ? validChoice(JSON.parse(text), count) : null;
  } catch {
    return null;
  }
}

export function saveChoice(store: KeyValueStore | null, index: number, count: number = APPEARANCES.length): void {
  const valid = validChoice(index, count);
  if (valid === null) return;
  try {
    store?.setItem(KEY, JSON.stringify(valid));
  } catch {
    return;
  }
}
