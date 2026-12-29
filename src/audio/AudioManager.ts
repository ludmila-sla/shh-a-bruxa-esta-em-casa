import type { NoiseSource } from "../core/Config";
import type { SoundPlayer } from "../world/Door";

interface Tone {
  readonly type: OscillatorType;
  readonly from: number;
  readonly to: number;
  readonly seconds: number;
  readonly gain: number;
}

const TONES: Partial<Record<NoiseSource, Tone>> = {
  doorQuiet: { type: "sine", from: 180, to: 150, seconds: 0.25, gain: 0.08 },
  doorRusty: { type: "sawtooth", from: 220, to: 90, seconds: 0.6, gain: 0.18 },
};

export type Cue = "footstep" | "pickup" | "unlock" | "meow" | "crash" | "squeak" | "win" | "lose" | "alert" | "scream" | "lantern" | "knock" | "steps" | "whisper";

const CUES: Readonly<Record<Cue, readonly Tone[]>> = {
  footstep: [{ type: "triangle", from: 90, to: 60, seconds: 0.08, gain: 0.05 }],
  pickup: [
    { type: "sine", from: 660, to: 990, seconds: 0.18, gain: 0.12 },
    { type: "sine", from: 990, to: 1320, seconds: 0.25, gain: 0.1 },
  ],
  unlock: [
    { type: "square", from: 300, to: 200, seconds: 0.1, gain: 0.08 },
    { type: "sine", from: 520, to: 780, seconds: 0.4, gain: 0.12 },
  ],
  meow: [
    { type: "sawtooth", from: 520, to: 920, seconds: 0.25, gain: 0.08 },
    { type: "sawtooth", from: 920, to: 430, seconds: 0.55, gain: 0.08 },
  ],
  crash: [
    { type: "sawtooth", from: 180, to: 40, seconds: 0.5, gain: 0.2 },
    { type: "square", from: 90, to: 30, seconds: 0.4, gain: 0.15 },
  ],
  squeak: [{ type: "square", from: 1500, to: 2400, seconds: 0.12, gain: 0.04 }],
  win: [
    { type: "sine", from: 523, to: 523, seconds: 0.3, gain: 0.14 },
    { type: "sine", from: 659, to: 659, seconds: 0.5, gain: 0.14 },
    { type: "sine", from: 784, to: 1046, seconds: 0.9, gain: 0.14 },
  ],
  lose: [{ type: "sawtooth", from: 400, to: 60, seconds: 0.9, gain: 0.16 }],
  alert: [{ type: "square", from: 300, to: 420, seconds: 0.3, gain: 0.08 }],
  scream: [{ type: "sawtooth", from: 700, to: 1300, seconds: 0.6, gain: 0.14 }],
  lantern: [{ type: "square", from: 1200, to: 700, seconds: 0.05, gain: 0.05 }],
  knock: [
    { type: "sine", from: 130, to: 70, seconds: 0.14, gain: 0.22 },
    { type: "sine", from: 130, to: 70, seconds: 0.14, gain: 0.22 },
    { type: "sine", from: 130, to: 70, seconds: 0.14, gain: 0.22 },
  ],
  steps: [
    { type: "triangle", from: 75, to: 45, seconds: 0.16, gain: 0.12 },
    { type: "triangle", from: 70, to: 42, seconds: 0.16, gain: 0.1 },
    { type: "triangle", from: 65, to: 40, seconds: 0.16, gain: 0.08 },
    { type: "triangle", from: 60, to: 38, seconds: 0.16, gain: 0.06 },
  ],
  whisper: [
    { type: "sawtooth", from: 2600, to: 1900, seconds: 0.35, gain: 0.018 },
    { type: "sawtooth", from: 2100, to: 2900, seconds: 0.45, gain: 0.014 },
  ],
};

const SPACING: Partial<Record<Cue, number>> = { win: 0.7, pickup: 0.7, meow: 0.9, knock: 2, steps: 2.6, whisper: 1.2 };

const MUSIC_NOTES = [110, 130.8, 146.8, 164.8, 130.8, 98, 123.5, 146.8];

export interface UnlockTarget {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

export class AudioManager implements SoundPlayer {
  private context: AudioContext | undefined;
  private master: GainNode | undefined;
  private volume = 0.8;
  private musicTimer: ReturnType<typeof setTimeout> | undefined;
  private musicStep = 0;
  private musicOn = false;

  constructor(private readonly createContext: () => AudioContext = () => new AudioContext()) {}

  get isUnlocked(): boolean {
    return this.context !== undefined;
  }

  unlock(): void {
    if (!this.context) {
      this.context = this.createContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === "suspended") void this.context.resume();
  }

  suspend(): void {
    if (this.context && this.context.state === "running") void this.context.suspend();
  }

  resume(): void {
    if (this.context && this.context.state !== "running") void this.context.resume();
  }

  play(sound: NoiseSource): void {
    const tone = TONES[sound];
    if (!this.context || !tone) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.from, now);
    oscillator.frequency.exponentialRampToValueAtTime(tone.to, now + tone.seconds);
    gain.gain.setValueAtTime(tone.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.seconds);
    oscillator.connect(gain).connect(this.output());
    oscillator.start(now);
    oscillator.stop(now + tone.seconds);
  }

  setVolume(value: number): void {
    this.volume = Math.min(1, Math.max(0, value));
    if (this.master) this.master.gain.value = this.volume;
  }

  private output(): AudioNode {
    return this.master ?? this.context!.destination;
  }

  private tone(tone: Tone, delay = 0): void {
    if (!this.context) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = tone.type;
    oscillator.frequency.setValueAtTime(tone.from, now);
    oscillator.frequency.exponentialRampToValueAtTime(tone.to, now + tone.seconds);
    gain.gain.setValueAtTime(tone.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.seconds);
    oscillator.connect(gain).connect(this.output());
    oscillator.start(now);
    oscillator.stop(now + tone.seconds);
  }

  cue(name: Cue): void {
    if (!this.context) return;
    let delay = 0;
    for (const tone of CUES[name]) {
      this.tone(tone, delay);
      delay += tone.seconds * (SPACING[name] ?? 0);
    }
  }

  startMusic(): void {
    if (this.musicOn) return;
    this.musicOn = true;
    const beat = (): void => {
      if (!this.musicOn) return;
      const note = MUSIC_NOTES[this.musicStep % MUSIC_NOTES.length]!;
      this.musicStep += 1;
      if (this.context && this.context.state === "running") {
        this.tone({ type: "triangle", from: note, to: note * 0.99, seconds: 1.4, gain: 0.035 });
        if (this.musicStep % 4 === 0) this.tone({ type: "sine", from: note * 4, to: note * 4, seconds: 0.8, gain: 0.012 });
      }
      this.musicTimer = setTimeout(beat, 1100);
    };
    beat();
  }

  stopMusic(): void {
    this.musicOn = false;
    if (this.musicTimer) clearTimeout(this.musicTimer);
  }

  attachUnlock(target: UnlockTarget): void {
    const events = ["keydown", "pointerdown", "touchend"];
    const handler = (): void => {
      this.unlock();
      for (const type of events) target.removeEventListener(type, handler);
    };
    for (const type of events) target.addEventListener(type, handler);
  }
}
