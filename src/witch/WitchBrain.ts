import { Config } from "../core/Config";
import type { Cell } from "../world/mansion/Grid";
import type { RoutineStop } from "../world/mansion/Layout";

export type WitchState = "PATRULHANDO" | "INVESTIGANDO" | "PROCURANDO" | "PERSEGUINDO" | "RETORNANDO";

export interface Perception {
  readonly playerVisible: Cell | null;
  readonly noise: Cell | null;
  readonly doorOpened: Cell | null;
  readonly displaced: Cell | null;
}

export interface Spot {
  readonly x: number;
  readonly z: number;
}

export interface HideCell {
  readonly id: string;
  readonly cell: Cell;
  /** Onde a bruxa para diante do esconderijo. */
  readonly stand?: Spot;
  /** Para onde ela olha quando para ali. */
  readonly look?: Spot;
}

export interface BrainOutput {
  readonly state: WitchState;
  readonly goal: Cell | null;
  readonly speed: number;
  readonly lookAround: boolean;
  readonly activity: RoutineStop["activity"] | null;
  readonly inspect: string | null;
  readonly pull: string | null;
  readonly stand: Spot | null;
  readonly look: Spot | null;
}

export type Measure = (from: Cell, to: Cell) => number;

export const NO_PERCEPTION: Perception = { playerVisible: null, noise: null, doorOpened: null, displaced: null };

const sameCell = (a: Cell, b: Cell): boolean => a.floor === b.floor && a.c === b.c && a.r === b.r;

export class WitchBrain {
  private current: WitchState = "PATRULHANDO";
  private stopIndex = 0;
  private wait = 0;
  private goal: Cell;
  private lastSeen: Cell | null = null;
  private lostFor = 0;
  private searchLeft = 0;
  private inspectQueue: HideCell[] = [];
  private inspecting: HideCell | null = null;
  private inspectLeft = 0;
  private shouldInspect = false;
  private pendingInspect: string | null = null;
  private readonly known = new Set<string>();
  private pulling: HideCell | null = null;
  private pullLeft = 0;
  private pendingPull: string | null = null;

  constructor(
    private readonly stops: readonly RoutineStop[],
    private readonly hides: readonly HideCell[],
    private readonly measure: Measure,
  ) {
    this.goal = this.stopCell(0);
  }

  get state(): WitchState {
    return this.current;
  }

  get routineIndex(): number {
    return this.stopIndex;
  }

  /** A bruxa viu alguém entrar no esconderijo: ela irá até lá buscar. */
  sawEntering(id: string): void {
    if (this.hides.some((h) => h.id === id)) this.known.add(id);
  }

  /** Esconderijo desocupado (ou pessoa já capturada): deixa de ser alvo. */
  forget(id: string): void {
    this.known.delete(id);
    if (this.pulling?.id === id) this.pulling = null;
  }

  reset(): void {
    this.known.clear();
    this.pulling = null;
    this.pendingPull = null;
    this.current = "PATRULHANDO";
    this.stopIndex = 0;
    this.wait = 0;
    this.goal = this.stopCell(0);
    this.lastSeen = null;
    this.lostFor = 0;
    this.searchLeft = 0;
    this.inspectQueue = [];
    this.inspecting = null;
    this.inspectLeft = 0;
    this.pendingInspect = null;
  }

  update(dt: number, self: Cell, arrived: boolean, perception: Perception): BrainOutput {
    this.pendingInspect = null;
    this.pendingPull = null;
    if (perception.playerVisible) {
      this.pulling = null;
      this.lastSeen = perception.playerVisible;
      this.lostFor = 0;
      this.enter("PERSEGUINDO");
      this.goal = perception.playerVisible;
    } else if (this.known.size > 0) {
      this.fetch(dt, arrived);
    } else {
      this.step(dt, self, arrived, perception);
    }
    return this.output();
  }

  private fetch(dt: number, arrived: boolean): void {
    if (!this.pulling || !this.known.has(this.pulling.id)) {
      this.pulling = this.hides.find((h) => this.known.has(h.id))!;
      this.pullLeft = Config.witch.pullSeconds;
      this.enter("PERSEGUINDO");
      this.goal = this.pulling.cell;
      return;
    }
    this.goal = this.pulling.cell;
    if (!arrived) return;
    this.pullLeft -= dt;
    if (this.pullLeft > 0) return;
    this.pendingPull = this.pulling.id;
    this.known.delete(this.pulling.id);
    this.pulling = null;
    this.lastSeen = this.goal;
    this.lostFor = 0;
  }

  private stopCell(index: number): Cell {
    const s = this.stops[index]!;
    return { floor: s.floor, c: s.c, r: s.r };
  }

  private enter(state: WitchState): void {
    if (this.current === state) return;
    this.current = state;
    this.wait = 0;
  }

  private startSearch(near: Cell, inspect: boolean, self: Cell): void {
    this.enter("PROCURANDO");
    this.searchLeft = Config.witch.searchSeconds;
    this.shouldInspect = inspect;
    this.goal = self;
    this.inspecting = null;
    this.inspectQueue = inspect
      ? this.hides
          .filter((h) => h.cell.floor === near.floor && this.measure(near, h.cell) <= Config.witch.inspectRadius)
          .sort((a, b) => this.measure(near, a.cell) - this.measure(near, b.cell))
          .slice(0, 3)
      : [];
  }

  private step(dt: number, self: Cell, arrived: boolean, perception: Perception): void {
    const alert = perception.noise ?? perception.doorOpened ?? perception.displaced;
    if (this.current === "PERSEGUINDO") {
      this.lostFor += dt;
      const at = this.lastSeen ?? self;
      this.goal = at;
      if (this.lostFor >= Config.witch.loseSightSeconds && (arrived || this.lostFor > Config.witch.loseSightSeconds * 2)) this.startSearch(at, true, self);
      return;
    }
    if (alert && (this.current === "PATRULHANDO" || this.current === "RETORNANDO" || this.current === "INVESTIGANDO")) {
      if (this.current !== "INVESTIGANDO" || !sameCell(this.goal, alert)) {
        this.enter("INVESTIGANDO");
        this.goal = alert;
      }
    }
    switch (this.current) {
      case "PATRULHANDO":
        this.patrol(dt, arrived);
        break;
      case "INVESTIGANDO":
        if (arrived) this.startSearch(this.goal, false, self);
        break;
      case "PROCURANDO":
        this.search(dt, self, arrived);
        break;
      case "RETORNANDO":
        if (arrived) {
          this.enter("PATRULHANDO");
          this.wait = 0;
        }
        break;
      default:
        break;
    }
  }

  private patrol(dt: number, arrived: boolean): void {
    const stop = this.stops[this.stopIndex]!;
    this.goal = this.stopCell(this.stopIndex);
    if (!arrived) return;
    this.wait += dt;
    if (this.wait >= stop.seconds) {
      this.wait = 0;
      this.stopIndex = (this.stopIndex + 1) % this.stops.length;
      this.goal = this.stopCell(this.stopIndex);
    }
  }

  private search(dt: number, self: Cell, arrived: boolean): void {
    if (this.inspecting) {
      this.goal = this.inspecting.cell;
      if (!arrived) return;
      this.inspectLeft -= dt;
      if (this.inspectLeft <= 0) {
        this.pendingInspect = this.inspecting.id;
        this.inspecting = null;
      }
      return;
    }
    const next = this.inspectQueue.shift();
    if (next && this.shouldInspect) {
      this.inspecting = next;
      this.inspectLeft = Config.witch.inspectSeconds;
      this.goal = next.cell;
      return;
    }
    this.searchLeft -= dt;
    this.goal = self;
    if (this.searchLeft <= 0) this.beginReturn(self);
  }

  private beginReturn(self: Cell): void {
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    this.stops.forEach((_, i) => {
      const d = this.measure(self, this.stopCell(i));
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    });
    this.stopIndex = best;
    this.goal = this.stopCell(best);
    this.enter("RETORNANDO");
  }

  private output(): BrainOutput {
    const hide = this.pulling ?? (this.current === "PROCURANDO" ? this.inspecting : null);
    const speed =
      this.current === "PERSEGUINDO"
        ? Config.witch.chaseSpeed
        : this.current === "INVESTIGANDO"
          ? Config.witch.investigateSpeed
          : Config.witch.walkSpeed;
    const waiting = this.current === "PATRULHANDO" && this.wait > 0;
    return {
      state: this.current,
      goal: this.current === "PROCURANDO" && !this.inspecting ? null : this.goal,
      speed,
      lookAround: this.current === "PROCURANDO" && !this.inspecting,
      activity: waiting ? this.stops[this.stopIndex]!.activity : null,
      inspect: this.pendingInspect,
      pull: this.pendingPull,
      stand: hide?.stand ?? null,
      look: hide?.look ?? null,
    };
  }
}
