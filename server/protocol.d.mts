export const MAX_MESSAGE_BYTES: number;
export const MAX_PLAYERS: number;
export const CODE_PATTERN: RegExp;
export const HOST_ONLY: ReadonlySet<string>;
export const RELAYED: ReadonlySet<string>;
export const CONTROL: ReadonlySet<string>;
export function validateEnvelope(raw: unknown): { ok: true; message: Record<string, unknown> } | { ok: false; reason: string };
