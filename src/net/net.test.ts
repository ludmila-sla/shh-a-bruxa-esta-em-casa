import { afterEach, describe, expect, it } from "vitest";
import { WebSocket as NodeSocket } from "ws";
import { createRelay, type Relay } from "../../server/relay.mjs";
import { MAX_MESSAGE_BYTES, validateEnvelope } from "../../server/protocol.mjs";
import { Interpolator, parseGameMessage, type Incoming } from "./protocol";
import { NetClient, type NetRole } from "./NetClient";
import { remoteMoving } from "./RemotePlayers";

describe("animação do jogador remoto", () => {
  it("agachado só anda quando há deslocamento", () => {
    expect(remoteMoving(3, 0, 1 / 60)).toBe(false);
    expect(remoteMoving(3, 0.02, 1 / 60)).toBe(true);
    expect(remoteMoving(3, 0, 0)).toBe(false);
  });

  it("parado, andando e correndo seguem o estado anunciado", () => {
    expect(remoteMoving(0, 0.02, 1 / 60)).toBe(false);
    expect(remoteMoving(1, 0, 1 / 60)).toBe(true);
    expect(remoteMoving(2, 0, 1 / 60)).toBe(true);
  });
});

describe("TEST-025: validação e limites", () => {
  it("rejeita envelope malformado, grande, desconhecido ou com código ruim", () => {
    expect(validateEnvelope("nao json").ok).toBe(false);
    expect(validateEnvelope("[]").ok).toBe(false);
    expect(validateEnvelope(JSON.stringify({ t: "hack" })).ok).toBe(false);
    expect(validateEnvelope(JSON.stringify({ t: "join", code: "../x" })).ok).toBe(false);
    expect(validateEnvelope("x".repeat(MAX_MESSAGE_BYTES + 1)).ok).toBe(false);
    expect(validateEnvelope(JSON.stringify({ t: "join", code: "abc234" })).ok).toBe(true);
    expect(validateEnvelope(JSON.stringify({ t: "create" })).ok).toBe(true);
  });

  it("valida conteúdo das mensagens de jogo", () => {
    const base = { t: "state", x: 1, y: 3.4, z: 2, yaw: 0.5, mv: 1, hid: 0, ap: 2, lt: 2, from: "p2" };
    expect(parseGameMessage(base)).not.toBeNull();
    expect(parseGameMessage({ ...base, x: 1e9 })).toBeNull();
    expect(parseGameMessage({ ...base, x: Number.NaN })).toBeNull();
    expect(parseGameMessage({ ...base, mv: 7 })).toBeNull();
    expect(parseGameMessage({ ...base, from: "<script>" })).toBeNull();
    expect(parseGameMessage({ t: "act", kind: "key", id: "chave", v: 1, from: "p1" })).not.toBeNull();
    expect(parseGameMessage({ t: "act", kind: "formatar", id: "x", v: 1, from: "p1" })).toBeNull();
    expect(parseGameMessage({ t: "cap", target: "p3", from: "p1" })).toEqual({ t: "cap", target: "p3", from: "p1" });
    expect(parseGameMessage(null)).toBeNull();
  });

  it("TEST-057: lampião, ruído de habilidade e susto só com valores conhecidos", () => {
    const base = { t: "state", x: 1, y: 3.4, z: 2, yaw: 0.5, mv: 1, hid: 0, ap: 2, lt: 0, from: "p2" };
    expect(parseGameMessage(base)).toMatchObject({ lt: 0 });
    for (const lt of [undefined, 3, -1, 1.5, "2"]) expect(parseGameMessage({ ...base, lt })).toBeNull();
    expect(parseGameMessage({ t: "act", kind: "noise", id: "shout", v: 1, from: "p2" })).not.toBeNull();
    expect(parseGameMessage({ t: "evt", id: "batida", from: "p1" })).toEqual({ t: "evt", id: "batida", from: "p1" });
    for (const id of ["nada", "constructor", "__proto__", 1, undefined]) expect(parseGameMessage({ t: "evt", id, from: "p1" })).toBeNull();
  });

  it("interpola entre amostras e gira pelo menor arco", () => {
    const i = new Interpolator(0.1);
    i.push({ time: 0, x: 0, y: 0, z: 0, yaw: 3 });
    i.push({ time: 1, x: 10, y: 0, z: 0, yaw: -3 });
    const mid = i.at(0.6)!;
    expect(mid.x).toBeCloseTo(5, 5);
    expect(Math.abs(Math.abs(mid.yaw) - Math.PI)).toBeLessThan(0.2);
  });
});

interface Peer {
  client: NetClient;
  messages: Incoming[];
  room: Promise<{ code: string; id: string; role: NetRole; hostId: string }>;
}

function connect(url: string, action: (c: NetClient) => void): Peer {
  const messages: Incoming[] = [];
  let resolve!: (v: { code: string; id: string; role: NetRole; hostId: string }) => void;
  const room = new Promise<{ code: string; id: string; role: NetRole; hostId: string }>((r) => (resolve = r));
  const client = new NetClient(
    { onRoom: (info) => resolve(info), onPeer: () => {}, onMessage: (m) => messages.push(m), onClosed: () => {} },
    url,
    (u) => new NodeSocket(u) as unknown as WebSocket,
  );
  action(client);
  return { client, messages, room };
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(check: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!check() && Date.now() < end) await wait(10);
}

describe("TEST-026: relay com vários clientes", () => {
  let relay: Relay | null = null;
  const peers: Peer[] = [];
  afterEach(async () => {
    for (const p of peers.splice(0)) p.client.close();
    await relay?.close();
    relay = null;
  });

  async function session(guests: number) {
    relay = await createRelay({ port: 0 });
    const url = `ws://127.0.0.1:${relay.port}`;
    const host = connect(url, (c) => c.host());
    peers.push(host);
    const info = await host.room;
    const others: Peer[] = [];
    for (let i = 0; i < guests; i++) {
      const g = connect(url, (c) => c.join(info.code));
      peers.push(g);
      others.push(g);
      await g.room;
    }
    return { host, others, hostId: info.id };
  }

  const snap = { t: "snap", seq: 1, wx: 3.2, wy: 0, wz: 4.1, wyaw: 1.1, ws: 3, wmv: 1, key: 0, ks: 3, unlocked: 0 } as const;

  it("2 clientes: anfitrião transmite a bruxa e o convidado recebe", async () => {
    const { host, others } = await session(1);
    host.client.send(snap);
    await until(() => others[0]!.messages.length > 0);
    expect(others[0]!.messages[0]).toMatchObject({ t: "snap", wx: 3.2, wz: 4.1, ws: 3 });
  });

  it("5 clientes: bruxa idêntica para todos e estado dos jogadores repassado", async () => {
    const { host, others } = await session(4);
    host.client.send(snap);
    others[0]!.client.send({ t: "state", x: 1, y: 3.4, z: 2, yaw: 0, mv: 1, hid: 0, ap: 1, lt: 1 });
    await until(() => others.every((o) => o.messages.some((m) => m.t === "snap")) && host.messages.length > 0);
    const seen = others.map((o) => o.messages.find((m) => m.t === "snap"));
    for (const s of seen) expect(s).toMatchObject({ wx: 3.2, wy: 0, wz: 4.1, wyaw: 1.1, ws: 3 });
    expect(host.messages.some((m) => m.t === "state")).toBe(true);
  });

  it("convidado não consegue forjar snapshot nem captura", async () => {
    const { host, others } = await session(2);
    others[0]!.client.send(snap);
    others[0]!.client.send({ t: "cap", target: others[1]!.client.id });
    await wait(150);
    expect(others[1]!.messages.some((m) => m.t === "snap" || m.t === "cap")).toBe(false);
    expect(host.messages.some((m) => m.t === "snap" || m.t === "cap")).toBe(false);
  });

  it("TEST-057: só o anfitrião anuncia susto, e o ruído do convidado chega a ele", async () => {
    const { host, others } = await session(2);
    others[0]!.client.send({ t: "evt", id: "batida" });
    others[0]!.client.send({ t: "act", kind: "noise", id: "shout", v: 1 });
    await until(() => host.messages.some((m) => m.t === "act"));
    await wait(100);
    expect(others[1]!.messages.some((m) => m.t === "evt")).toBe(false);
    expect(host.messages.some((m) => m.t === "evt")).toBe(false);
    host.client.send({ t: "evt", id: "passos" });
    await until(() => others.every((o) => o.messages.some((m) => m.t === "evt")));
    for (const o of others) expect(o.messages.find((m) => m.t === "evt")).toMatchObject({ id: "passos" });
  });

  it("captura individual chega a todos com o alvo correto", async () => {
    const { host, others } = await session(2);
    host.client.send({ t: "cap", target: others[1]!.client.id });
    await until(() => others.every((o) => o.messages.some((m) => m.t === "cap")));
    for (const o of others) expect(o.messages.find((m) => m.t === "cap")).toMatchObject({ target: others[1]!.client.id });
  });

  it("sala inexistente e anfitrião que sai encerram a sessão", async () => {
    relay = await createRelay({ port: 0 });
    const url = `ws://127.0.0.1:${relay.port}`;
    const reasons: string[] = [];
    const lone = new NetClient(
      { onRoom: () => {}, onPeer: () => {}, onMessage: () => {}, onClosed: (r) => reasons.push(r) },
      url,
      (u) => new NodeSocket(u) as unknown as WebSocket,
    );
    lone.join("ZZZZZZ");
    await until(() => reasons.length > 0);
    expect(reasons[0]).toBe("sala-inexistente");
    lone.close();

    const host = connect(url, (c) => c.host());
    const info = await host.room;
    const closed: string[] = [];
    const guest = new NetClient(
      { onRoom: () => {}, onPeer: () => {}, onMessage: () => {}, onClosed: (r) => closed.push(r) },
      url,
      (u) => new NodeSocket(u) as unknown as WebSocket,
    );
    guest.join(info.code);
    await wait(100);
    host.client.close();
    await until(() => closed.length > 0);
    expect(closed[0]).toBe("anfitriao-saiu");
    guest.close();
  });
});
