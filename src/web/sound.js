// Every sound is made here from plain waves. There are no audio files.
let ctx = null, out = null, end = null, muted = false;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function wake() {
  if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -10; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = 0; stop.release.value = 0.08; end = ctx.createGain(); end.gain.value = 0.8; out.connect(stop).connect(end).connect(ctx.destination); }
  if (ctx.state === "suspended") ctx.resume();
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); end.connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(d); } };
}
function tone(f, loud, long, { type = "sine", to = f, wait = 0 } = {}) {
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long * 0.8);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long);
}
export function found() { if (!ctx) return; tone(180, 0.6, 0.22, { to: 620 }); [523, 659, 784, 1047].forEach((f, i) => { tone(f, 0.3, 1.5, { type: "triangle", wait: 0.14 + i * 0.07 }); tone(f * 2, 0.07, 0.8, { wait: 0.14 + i * 0.07 }); }); }
export function lost() { if (ctx) tone(420, 0.35, 0.35, { to: 130, type: "triangle" }); }
const SNEAKY = [0, 7, 3, 7, 5, 8, 3, 7, 0, 7, 3, 10, 8, 7, 5, 2], HAPPY = [15, 10, 7, 10, 17, 12, 8, 12, 17, 14, 10, 14, 19, 15, 10, 15];
let due = 0, beat = 0, tune = null;
export function music(next) { // tiptoes while the video walks around the table, and cheers up once the drawing stands
  if (!ctx || !next) { due = 0; tune = null; return; } const t = ctx.currentTime, notes = next === "sneaky" ? SNEAKY : HAPPY;
  if (!due || due < t - 0.5 || tune !== next) { due = t + (tune ? 0.75 : 0.05); beat = 0; tune = next; }
  while (due < t + 0.12) { const f = 220 * 2 ** (notes[beat % 16] / 12), low = next === "sneaky" ? 110 : [130.8, 87.3, 98, 130.8][(beat >> 2) % 4]; tone(f, 0.26, 0.24, { type: "triangle", wait: due - t }); if (beat % 4 === 0) tone(low, 0.35, 0.5, { type: "triangle", wait: due - t }); beat++; due += 0.2; }
}
