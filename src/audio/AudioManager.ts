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

export interface UnlockTarget {
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

export class AudioManager implements SoundPlayer {
  private context: AudioContext | undefined;

  constructor(private readonly createContext: () => AudioContext = () => new AudioContext()) {}

  get isUnlocked(): boolean {
    return this.context !== undefined;
  }

  unlock(): void {
    if (!this.context) this.context = this.createContext();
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
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + tone.seconds);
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
