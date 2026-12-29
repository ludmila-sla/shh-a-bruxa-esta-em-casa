export type ObjectiveStage = "CHAVE" | "PORTA" | "FUGA" | "VENCEU";

export const OBJECTIVE_TEXT: Readonly<Record<ObjectiveStage, string>> = {
  CHAVE: "Encontre a chave dourada escondida na mansão",
  PORTA: "Destranque a porta da frente",
  FUGA: "Corra para fora!",
  VENCEU: "Você escapou!",
};

/** Progresso do objetivo: chave, porta principal e saída. */
export class Objective {
  private hasKey = false;
  private unlocked = false;
  private escaped = false;

  get stage(): ObjectiveStage {
    if (this.escaped) return "VENCEU";
    if (this.unlocked) return "FUGA";
    return this.hasKey ? "PORTA" : "CHAVE";
  }

  get text(): string {
    return OBJECTIVE_TEXT[this.stage];
  }

  get keyTaken(): boolean {
    return this.hasKey;
  }

  get doorUnlocked(): boolean {
    return this.unlocked;
  }

  takeKey(): boolean {
    if (this.hasKey) return false;
    this.hasKey = true;
    return true;
  }

  unlockDoor(): boolean {
    if (!this.hasKey || this.unlocked) return false;
    this.unlocked = true;
    return true;
  }

  reachExit(): boolean {
    if (!this.unlocked || this.escaped) return false;
    this.escaped = true;
    return true;
  }

  reset(): void {
    this.hasKey = false;
    this.unlocked = false;
    this.escaped = false;
  }
}
