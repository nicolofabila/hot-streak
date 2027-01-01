let ctx: AudioContext | null = null;
let on = true;
export const soundOn = () => on;
export function setSound(v: boolean) { on = v; session(); try { localStorage.setItem('sound', v ? '1' : '0'); } catch {} }

/** iPhones mute web games in silent mode unless they ask to count as playback, like a video does. */
function session() {
  const s = (navigator as { audioSession?: { type: string } }).audioSession;
  try { if (s) s.type = on ? 'playback' : 'ambient'; } catch {}
}
/** Browsers only allow sound after a tap, and take it away during calls or in other apps, so every tap checks. */
function wake() {
  if (!on) return;
  if (!ctx || ctx.state === 'closed') { session(); ctx = new AudioContext(); }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
}
export function initSound() {
  try { on = localStorage.getItem('sound') !== '0'; } catch {}
  const taps = ['pointerup', 'touchend', 'click', 'keydown'];      // phones differ on which of these counts
  taps.forEach((e) => addEventListener(e, wake, true));
  return () => taps.forEach((e) => removeEventListener(e, wake, true));
}
/** [pitch, seconds], one after another. */
const TUNES = {
  tap: [[520, 0.03]], coin: [[880, 0.05], [1320, 0.1]], turn: [[440, 0.08], [660, 0.08], [880, 0.2]], chat: [[700, 0.04], [930, 0.07]],
  run: [[220, 0.06], [0, 0.06], [260, 0.06], [0, 0.06], [300, 0.06]], back: [[300, 0.07], [0, 0.05], [240, 0.07], [0, 0.05], [190, 0.09]],
  star: [[660, 0.05], [880, 0.05], [1175, 0.05], [1568, 0.14]], veer: [[400, 0.05], [500, 0.05], [600, 0.05], [500, 0.08]], spin: [[500, 0.05], [700, 0.05], [500, 0.05], [700, 0.05], [900, 0.08]],
  fall: [[600, 0.05], [480, 0.05], [360, 0.05], [240, 0.05], [90, 0.2]], up: [[300, 0.06], [450, 0.06], [600, 0.12]],
  out: [[330, 0.14], [294, 0.14], [262, 0.14], [196, 0.35]], finish: [[523, 0.09], [659, 0.09], [784, 0.09], [1047, 0.3]],
  fold: [[90, 0.1], [110, 0.1], [90, 0.1], [130, 0.1], [160, 0.2]], count: [[440, 0.1]], go: [[880, 0.3]],
  won: [[587, 0.1], [740, 0.1], [880, 0.1], [1175, 0.3]], lost: [[311, 0.14], [277, 0.14], [208, 0.3]],
  laugh: [[784, 0.05], [659, 0.05], [784, 0.05], [659, 0.05], [880, 0.09]], groan: [[220, 0.12], [185, 0.12], [156, 0.2]],
  shock: [[330, 0.04], [988, 0.16]], cry: [[587, 0.1], [523, 0.1], [440, 0.18]], rage: [[110, 0.05], [104, 0.05], [110, 0.05], [98, 0.14]], love: [[659, 0.07], [831, 0.07], [988, 0.16]],
} satisfies Record<string, [number, number][]>;
export type Tune = keyof typeof TUNES;
export function play(name: Tune) {
  if (!on || !ctx || ctx.state !== 'running' || document.hidden) return;
  let t = ctx.currentTime;
  for (const [f, d] of TUNES[name]) {
    if (f) {
      const o = ctx.createOscillator(), v = ctx.createGain();
      o.type = 'square'; o.frequency.value = f; v.gain.setValueAtTime(0.05, t); v.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + d);
    }
    t += d;
  }
}
