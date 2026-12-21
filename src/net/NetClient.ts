import type { GameMessage, Incoming } from "./protocol";
import { parseGameMessage } from "./protocol";

export type NetRole = "host" | "guest";

export interface NetEvents {
  onRoom(info: { code: string; id: string; role: NetRole; hostId: string; peers: readonly string[] }): void;
  onPeer(id: string, joined: boolean): void;
  onMessage(message: Incoming): void;
  onClosed(reason: string): void;
}

export function relayUrl(env: Record<string, unknown> = import.meta.env): string {
  const url = env.VITE_RELAY_URL;
  return typeof url === "string" && url.length > 0 ? url : "ws://localhost:8787";
}

type SocketFactory = (url: string) => WebSocket;

/** Cliente do relay: cria ou entra em salas e troca mensagens validadas. */
export class NetClient {
  private socket: WebSocket | null = null;
  private selfId = "";

  constructor(
    private readonly events: NetEvents,
    private readonly url: string = relayUrl(),
    private readonly factory: SocketFactory = (u) => new WebSocket(u),
  ) {}

  get id(): string {
    return this.selfId;
  }

  get connected(): boolean {
    return this.socket?.readyState === 1;
  }

  host(): void {
    this.open({ t: "create" }, "host");
  }

  join(code: string): void {
    this.open({ t: "join", code: code.trim().toUpperCase() }, "guest");
  }

  send(message: GameMessage): void {
    if (this.connected) this.socket!.send(JSON.stringify(message));
  }

  close(): void {
    this.socket?.close();
    this.socket = null;
  }

  private open(first: Record<string, unknown>, role: NetRole): void {
    this.close();
    let socket: WebSocket;
    try {
      socket = this.factory(this.url);
    } catch {
      this.events.onClosed("sem-conexao");
      return;
    }
    this.socket = socket;
    socket.onopen = () => socket.send(JSON.stringify(first));
    socket.onerror = () => this.events.onClosed("sem-conexao");
    socket.onclose = () => {
      if (this.socket === socket) {
        this.socket = null;
        this.events.onClosed("desconectado");
      }
    };
    socket.onmessage = (event) => {
      let data: unknown;
      try {
        data = JSON.parse(String(event.data));
      } catch {
        return;
      }
      this.handle(data, role);
    };
  }

  private handle(data: unknown, role: NetRole): void {
    if (typeof data !== "object" || data === null) return;
    const m = data as Record<string, unknown>;
    switch (m.t) {
      case "created":
        if (typeof m.code === "string" && typeof m.id === "string") {
          this.selfId = m.id;
          this.events.onRoom({ code: m.code, id: m.id, role, hostId: m.id, peers: [] });
        }
        return;
      case "joined":
        if (typeof m.code === "string" && typeof m.id === "string" && typeof m.host === "string" && Array.isArray(m.peers)) {
          this.selfId = m.id;
          this.events.onRoom({ code: m.code, id: m.id, role, hostId: m.host, peers: m.peers.filter((p): p is string => typeof p === "string") });
        }
        return;
      case "peer":
        if (typeof m.id === "string" && typeof m.joined === "boolean") this.events.onPeer(m.id, m.joined);
        return;
      case "closed":
        this.events.onClosed("anfitriao-saiu");
        return;
      case "error":
        this.events.onClosed(typeof m.reason === "string" ? m.reason : "erro");
        return;
      default: {
        const parsed = parseGameMessage(m);
        if (parsed) this.events.onMessage(parsed);
      }
    }
  }
}
