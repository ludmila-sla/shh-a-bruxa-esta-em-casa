export const MAX_MESSAGE_BYTES = 1024;
export const MAX_PLAYERS = 6;
export const CODE_PATTERN = /^[A-Z0-9]{6}$/;
export const HOST_ONLY = new Set(["snap", "cap", "win", "evt"]);
export const RELAYED = new Set(["state", "snap", "act", "cap", "win", "evt"]);
export const CONTROL = new Set(["create", "join"]);

/**
 * Valida o envelope de uma mensagem bruta recebida pelo relay.
 * @param {unknown} raw
 * @returns {{ok: true, message: Record<string, unknown>} | {ok: false, reason: string}}
 */
export function validateEnvelope(raw) {
  const text = typeof raw === "string" ? raw : Buffer.isBuffer(raw) ? raw.toString("utf8") : null;
  if (text === null) return { ok: false, reason: "formato" };
  if (Buffer.byteLength(text) > MAX_MESSAGE_BYTES) return { ok: false, reason: "tamanho" };
  let message;
  try {
    message = JSON.parse(text);
  } catch {
    return { ok: false, reason: "json" };
  }
  if (typeof message !== "object" || message === null || Array.isArray(message)) return { ok: false, reason: "objeto" };
  const type = message.t;
  if (typeof type !== "string" || !(CONTROL.has(type) || RELAYED.has(type))) return { ok: false, reason: "tipo" };
  if (type === "join" && (typeof message.code !== "string" || !CODE_PATTERN.test(message.code.toUpperCase()))) {
    return { ok: false, reason: "codigo" };
  }
  return { ok: true, message };
}
