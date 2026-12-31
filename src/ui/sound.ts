/** Small synthesised effects; no audio files. Solemn scenes never call this. */
let ctx: AudioContext | null = null;
let muted = false;
export const setMuted = (m: boolean) => { muted = m; };

function tone(f: number, to: number, d: number, type: OscillatorType, v = 0.12, at = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d);
}
function noise(d: number, freq: number, v = 0.15, at = 0) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, n, ctx.sampleRate), a = buf.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v;
  s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + at);
}
const FX = {
  tap: () => noise(0.04, 2600, 0.12),
  card: () => { noise(0.09, 1800, 0.35); tone(240, 160, 0.06, 'triangle', 0.06); },
  hit: () => { noise(0.14, 320, 0.7); tone(130, 50, 0.16, 'sine', 0.25); },
  drum: () => { [0, 0.16, 0.32].forEach(t => { tone(110, 45, 0.18, 'sine', 0.3, t); noise(0.05, 500, 0.3, t); }); },
  whistle: () => { tone(2100, 2300, 0.14, 'square', 0.03); tone(2300, 2050, 0.24, 'square', 0.03, 0.16); },
  crowd: () => { for (let i = 0; i < 9; i++) { noise(0.5, 500 + i * 130, 0.12, i * 0.07); tone(190 + i * 23, 230 + i * 20, 0.45, 'sawtooth', 0.012, i * 0.06); } },
  lose: () => { tone(220, 90, 0.9, 'sawtooth', 0.07); tone(165, 60, 1.1, 'sine', 0.14, 0.1); },
  coin: () => { tone(900, 1300, 0.09, 'triangle', 0.09); tone(1300, 1700, 0.12, 'triangle', 0.09, 0.08); },
  shady: () => { tone(98, 92, 0.5, 'sawtooth', 0.07); tone(104, 98, 0.5, 'sawtooth', 0.06, 0.05); },
};
export function play(k: keyof typeof FX) {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    FX[k]();
  } catch { /* no audio is fine */ }
}
