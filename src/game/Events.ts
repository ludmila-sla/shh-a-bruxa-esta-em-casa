import type { Cue } from "../audio/AudioManager";

export type ComicEvent = "gato" | "quadro" | "rato" | "porta" | "tropeco" | "batida" | "passos" | "sussurro";

export const EVENT_TEXT: Readonly<Record<ComicEvent, string>> = {
  gato: "Miau! Um gato aprontou no escuro.",
  quadro: "Um quadro despencou da parede!",
  rato: "Um ratinho passou correndo...",
  porta: "Uma porta rangeu sozinha.",
  tropeco: "Você tropeçou no tapete!",
  batida: "Três batidas secas ecoam pela casa...",
  passos: "Passos... mas não são seus.",
  sussurro: "Alguém sussurrou bem perto de você.",
};

/** Som de cada susto; porta e quadro já soam pela própria ação. */
export const EVENT_CUE: Readonly<Partial<Record<ComicEvent, Cue>>> = {
  gato: "meow",
  rato: "squeak",
  tropeco: "crash",
  batida: "knock",
  passos: "steps",
  sussurro: "whisper",
};

export interface SchedulerOptions {
  readonly minInterval: number;
  readonly maxInterval: number;
}

export const DEFAULT_SCHEDULE: SchedulerOptions = { minInterval: 12, maxInterval: 28 };

/** Sorteia eventos cômicos com intervalo mínimo entre eles e sem repetir o último. */
export class EventScheduler {
  private next: number;
  private last: ComicEvent | null = null;

  constructor(
    private readonly random: () => number = Math.random,
    private readonly options: SchedulerOptions = DEFAULT_SCHEDULE,
    start = 0,
  ) {
    this.next = start + this.gap();
  }

  private gap(): number {
    return this.options.minInterval + this.random() * (this.options.maxInterval - this.options.minInterval);
  }

  poll(now: number, available: readonly ComicEvent[]): ComicEvent | null {
    if (now < this.next || available.length === 0) return null;
    const pool = available.filter((e) => e !== this.last);
    const list = pool.length > 0 ? pool : available;
    const pick = list[Math.min(list.length - 1, Math.floor(this.random() * list.length))]!;
    this.last = pick;
    this.next = now + this.gap();
    return pick;
  }

  reset(now: number): void {
    this.last = null;
    this.next = now + this.gap();
  }
}
