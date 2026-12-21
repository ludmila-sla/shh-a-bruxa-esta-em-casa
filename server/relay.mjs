import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import { HOST_ONLY, MAX_MESSAGE_BYTES, MAX_PLAYERS, RELAYED, validateEnvelope } from "./protocol.mjs";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RATE_LIMIT_PER_SECOND = 60;

function makeCode(rooms) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const bytes = randomBytes(6);
    let code = "";
    for (const b of bytes) code += ALPHABET[b % ALPHABET.length];
    if (!rooms.has(code)) return code;
  }
  throw new Error("sem codigo livre");
}

/**
 * Relay de salas: repassa mensagens entre jogadores da mesma sala e só aceita
 * `snap`, `cap` e `win` vindos do anfitrião.
 * @param {{port: number, host?: string}} options
 */
export async function createRelay(options) {
  const rooms = new Map();
  const wss = new WebSocketServer({ port: options.port, host: options.host ?? "127.0.0.1", maxPayload: MAX_MESSAGE_BYTES * 2 });
  let nextId = 1;
  await new Promise((resolve, reject) => {
    wss.once("listening", resolve);
    wss.once("error", reject);
  });

  const send = (socket, message) => {
    if (socket.readyState === 1) socket.send(JSON.stringify(message));
  };

  const leave = (socket) => {
    const room = rooms.get(socket.room);
    if (!room) return;
    room.members.delete(socket.id);
    if (socket.id === room.host) {
      for (const member of room.members.values()) {
        send(member, { t: "closed" });
        member.room = undefined;
      }
      rooms.delete(socket.room);
    } else {
      for (const member of room.members.values()) send(member, { t: "peer", id: socket.id, joined: false });
    }
    socket.room = undefined;
  };

  wss.on("connection", (socket) => {
    socket.id = `p${nextId++}`;
    socket.room = undefined;
    socket.windowStart = Date.now();
    socket.count = 0;

    socket.on("message", (data, isBinary) => {
      const now = Date.now();
      if (now - socket.windowStart >= 1000) {
        socket.windowStart = now;
        socket.count = 0;
      }
      socket.count += 1;
      if (socket.count > RATE_LIMIT_PER_SECOND) return;
      if (isBinary) return send(socket, { t: "error", reason: "formato" });
      const checked = validateEnvelope(data);
      if (!checked.ok) return send(socket, { t: "error", reason: checked.reason });
      const message = checked.message;
      const type = message.t;

      if (type === "create") {
        if (socket.room) return send(socket, { t: "error", reason: "ja-esta-em-sala" });
        const code = makeCode(rooms);
        rooms.set(code, { host: socket.id, members: new Map([[socket.id, socket]]) });
        socket.room = code;
        return send(socket, { t: "created", code, id: socket.id });
      }
      if (type === "join") {
        if (socket.room) return send(socket, { t: "error", reason: "ja-esta-em-sala" });
        const code = String(message.code).toUpperCase();
        const room = rooms.get(code);
        if (!room) return send(socket, { t: "error", reason: "sala-inexistente" });
        if (room.members.size >= MAX_PLAYERS) return send(socket, { t: "error", reason: "sala-cheia" });
        for (const member of room.members.values()) send(member, { t: "peer", id: socket.id, joined: true });
        room.members.set(socket.id, socket);
        socket.room = code;
        return send(socket, { t: "joined", code, id: socket.id, host: room.host, peers: [...room.members.keys()].filter((id) => id !== socket.id) });
      }
      if (!RELAYED.has(type) || !socket.room) return;
      const room = rooms.get(socket.room);
      if (!room) return;
      if (HOST_ONLY.has(type) && socket.id !== room.host) return send(socket, { t: "error", reason: "somente-anfitriao" });
      const out = { ...message, from: socket.id };
      for (const member of room.members.values()) if (member !== socket) send(member, out);
    });

    socket.on("close", () => leave(socket));
    socket.on("error", () => leave(socket));
  });

  return {
    wss,
    rooms,
    get port() {
      return wss.address().port;
    },
    close() {
      return new Promise((resolve) => {
        for (const client of wss.clients) client.terminate();
        wss.close(() => resolve(undefined));
      });
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? "127.0.0.1";
  await createRelay({ port, host });
  console.log(`relay em ws://${host}:${port}`);
}
