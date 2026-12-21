export interface Relay {
  readonly port: number;
  readonly rooms: Map<string, unknown>;
  close(): Promise<void>;
}
export function createRelay(options: { port: number; host?: string }): Promise<Relay>;
