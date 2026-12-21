export interface Settings {
  readonly volume: number;
  readonly sensitivity: number;
}

export const DEFAULT_SETTINGS: Settings = { volume: 0.8, sensitivity: 1 };
export const SENSITIVITY_RANGE = { min: 0.4, max: 2.2 } as const;
const KEY = "shhh.settings.v1";

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function sanitizeSettings(raw: unknown): Settings {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    volume: clamp(source.volume, 0, 1, DEFAULT_SETTINGS.volume),
    sensitivity: clamp(source.sensitivity, SENSITIVITY_RANGE.min, SENSITIVITY_RANGE.max, DEFAULT_SETTINGS.sensitivity),
  };
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadSettings(store: KeyValueStore | null): Settings {
  try {
    const text = store?.getItem(KEY);
    return sanitizeSettings(text ? JSON.parse(text) : null);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(store: KeyValueStore | null, settings: Settings): void {
  try {
    store?.setItem(KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
