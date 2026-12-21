export type GameStatus = "JOGANDO" | "CAPTURADO";

export const RESTART_LOCKOUT_SECONDS = 0.6;

export function isDetected(seenByWitch: boolean, playerHidden: boolean): boolean {
  return seenByWitch && !playerHidden;
}

export function isInGrace(now: number, graceUntil: number): boolean {
  return now < graceUntil;
}

export class GameState {
  private current: GameStatus = "JOGANDO";
  private capturedAt = 0;

  get status(): GameStatus {
    return this.current;
  }

  capture(now: number): void {
    if (this.current === "CAPTURADO") return;
    this.current = "CAPTURADO";
    this.capturedAt = now;
  }

  canRestart(now: number): boolean {
    return this.current === "CAPTURADO" && now - this.capturedAt >= RESTART_LOCKOUT_SECONDS;
  }

  restart(): void {
    this.current = "JOGANDO";
  }
}
