/** Estado do lampião na rede: 0 sem lampião, 1 apagado, 2 aceso. */
export type LanternCode = 0 | 1 | 2;

/** O lampião do jogador: pego no início, depois acende e apaga. */
export class Lantern {
  private held = false;
  private burning = false;

  get carried(): boolean {
    return this.held;
  }

  get lit(): boolean {
    return this.burning;
  }

  get code(): LanternCode {
    if (!this.held) return 0;
    return this.burning ? 2 : 1;
  }

  take(): boolean {
    if (this.held) return false;
    this.held = true;
    this.burning = true;
    return true;
  }

  toggle(): boolean {
    if (!this.held) return false;
    this.burning = !this.burning;
    return true;
  }

  reset(): void {
    this.held = false;
    this.burning = false;
  }
}
