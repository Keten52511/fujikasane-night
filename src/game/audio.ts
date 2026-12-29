// WebAudio synthesized SFX. No original music, no voice cloning — all
// sounds are generated from oscillators and filtered noise at runtime.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;

export function setMuted(m: boolean) {
  muted = m;
  if (master && ctx) master.gain.setValueAtTime(m ? 0 : 0.5, ctx.currentTime);
}
export function isMuted() {
  return muted;
}

/** Must be called from a user gesture at least once. */
export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
}

function noiseBuffer(seconds: number): AudioBuffer | null {
  if (!ctx) return null;
  const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function noise(
  dur: number,
  filterType: BiquadFilterType,
  f0: number,
  f1: number,
  gain: number,
  q = 1,
  delay = 0,
  attack = 0,
) {
  if (!ctx || !master || muted) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f0, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = ctx.createGain();
  if (attack > 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  } else {
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  }
  src.connect(filter).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur);
}

/** Droplet sparkle: a few short high sine pings at random pitches. */
function droplets(count: number, delay = 0, spread = 0.35) {
  for (let i = 0; i < count; i++) {
    const f = 1500 + Math.random() * 1900;
    tone("sine", f, f * 0.72, 0.09, 0.05, delay + Math.random() * spread);
  }
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, gain: number, delay = 0) {
  if (!ctx || !master || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export const sfx = {
  swing() {
    // blade whoosh + a flick of water off the edge
    noise(0.16, "bandpass", 2600, 700, 0.35, 2.2);
    noise(0.22, "bandpass", 900, 2400, 0.16, 1.1, 0.02);
    droplets(2, 0.05, 0.15);
  },
  swingHeavy() {
    noise(0.24, "bandpass", 1800, 420, 0.5, 1.8);
    noise(0.34, "bandpass", 600, 2000, 0.3, 1.0, 0.02);
    noise(0.3, "lowpass", 700, 160, 0.22, 1, 0.03);
    droplets(4, 0.06, 0.2);
  },
  hit() {
    noise(0.12, "lowpass", 1400, 300, 0.55);
    tone("triangle", 220, 90, 0.14, 0.35);
  },
  crit() {
    noise(0.18, "highpass", 900, 2400, 0.4);
    tone("sine", 1320, 1980, 0.22, 0.22);
    tone("triangle", 330, 120, 0.18, 0.4);
  },
  hurt() {
    tone("sawtooth", 320, 140, 0.22, 0.28);
    noise(0.16, "lowpass", 900, 250, 0.4);
  },
  dodge() {
    noise(0.2, "bandpass", 600, 1900, 0.22, 1.4);
  },
  jump() {
    noise(0.14, "bandpass", 500, 1100, 0.14, 1.2);
  },
  /** 壹之型: breath intake (windup) -> slash crack -> wave roar -> spray. */
  waterSlash() {
    // 全集中呼吸 intake swelling through the windup
    noise(0.24, "bandpass", 480, 1500, 0.22, 1.6, 0, 0.18);
    tone("sine", 392, 587, 0.24, 0.05, 0);
    // blade crack at release (~0.2s, synced to the swing)
    noise(0.18, "bandpass", 3400, 800, 0.55, 2.4, 0.2);
    tone("sine", 1568, 2093, 0.16, 0.1, 0.2);
    // the wave itself: deep roar rolling out
    noise(0.85, "lowpass", 900, 140, 0.65, 0.8, 0.22, 0.1);
    noise(0.8, "bandpass", 700, 2600, 0.42, 1.0, 0.22, 0.08);
    noise(0.7, "highpass", 1800, 4600, 0.2, 1, 0.26);
    droplets(9, 0.3, 0.55);
  },
  /** 贰之型: rising spin whooshes, one per half-turn, spray throughout. */
  waterWheel() {
    noise(0.22, "bandpass", 500, 1700, 0.3, 1.4, 0, 0.08);
    for (let i = 0; i < 4; i++) {
      const d = 0.08 + i * 0.16;
      noise(0.2, "bandpass", 700 + i * 260, 2400 + i * 300, 0.42, 1.1, d);
      noise(0.22, "lowpass", 800, 200, 0.3, 0.9, d);
    }
    tone("sine", 440, 990, 0.6, 0.1, 0.05);
    droplets(10, 0.1, 0.6);
  },
  /** Water bursting on impact (skill hits, landings). */
  splashHit(big = false) {
    noise(big ? 0.55 : 0.34, "lowpass", 1100, 180, big ? 0.7 : 0.45, 0.9);
    noise(0.4, "bandpass", 900, 3000, 0.4, 1.0);
    noise(0.3, "highpass", 2200, 5200, 0.22);
    droplets(big ? 10 : 6, 0.02, 0.4);
  },
  slam() {
    noise(0.4, "lowpass", 500, 60, 0.9);
    tone("sine", 110, 38, 0.45, 0.8);
  },
  spike() {
    noise(0.22, "bandpass", 300, 1500, 0.45, 1.6);
  },
  roar() {
    tone("sawtooth", 82, 55, 0.9, 0.5);
    tone("sawtooth", 123, 73, 0.9, 0.35, 0.05);
    noise(0.85, "lowpass", 700, 180, 0.5);
  },
  phase() {
    tone("sawtooth", 98, 196, 0.6, 0.35);
    noise(0.6, "bandpass", 400, 1600, 0.4, 1.2);
  },
  victory() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => tone("triangle", f, f, 0.5, 0.3, i * 0.16));
    noise(0.9, "bandpass", 1200, 3000, 0.12);
  },
  defeat() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => tone("triangle", f, f * 0.97, 0.55, 0.3, i * 0.2));
  },
  /** Skill cut-in: deep impact boom + breath swell + water shimmer. */
  cutin() {
    tone("sine", 130, 38, 0.7, 0.85);
    noise(0.55, "lowpass", 800, 90, 0.6);
    noise(0.8, "bandpass", 420, 1900, 0.3, 1.5, 0.05, 0.55);
    tone("sine", 523, 784, 0.8, 0.07, 0.08);
    droplets(8, 0.25, 0.5);
  },
  ui() {
    tone("sine", 880, 880, 0.08, 0.15);
  },
};
