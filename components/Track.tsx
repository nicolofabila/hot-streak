'use client';
import { useEffect, useRef } from 'react';
import { FINISH, LANES, MASCOTS, type Mascot, type Runner, type Step } from '@/lib/engine';

export const W = 195, H = 116;
const X0 = 9, CELL = 12, TOP = 36, LANE = 18, S = 20;
const LINE = X0 + FINISH * CELL;
const SHIRTS = ['#e05040', '#f8c830', '#48b868', '#5090f0', '#e880b0', '#f0e8d8', '#8860c8'];

let sheets: Promise<Record<Mascot, HTMLImageElement>> | null = null;
const loadSheets = () => (sheets ??= Promise.all(MASCOTS.map((m) => new Promise<[Mascot, HTMLImageElement]>((ok, no) => {
  const i = new Image(); i.onload = () => ok([m, i]); i.onerror = no; i.src = `/sprites/${m}.png`;
}))).then((a) => Object.fromEntries(a) as Record<Mascot, HTMLImageElement>));

/** What the track should look like right now: a move from one moment to the next, `t` from 0 to 1. */
export type Scene = { from: Runner[]; step: Step | null; fold: number; t: number; cheer: boolean };

function draw(c: CanvasRenderingContext2D, imgs: Record<Mascot, HTMLImageElement>, s: Scene, now: number) {
  const box = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  box('#1c1c40', 0, 0, W, H);
  // the crowd
  for (let row = 0; row < 4; row++) for (let i = 0; i < 34; i++) {
    const n = i * 3 + row * 5 + ((i * i) % 5), hop = s.cheer ? (Math.floor(now / 130) + n) % 3 === 0 : (Math.floor(now / 500) + n) % 9 === 0;
    const x = i * 6 - (row % 2) * 3, y = 4 + row * 7 - (hop ? 2 : 0);
    box(SHIRTS[n % 7], x, y + 3, 5, 6); box(n % 3 ? '#e8b890' : '#a87050', x + 1, y, 3, 3);
  }
  box('#141428', 0, 31, W, 5); for (let x = 2; x < W; x += 12) box('#f8d048', x, 33, 6, 1);
  // the track
  box('#c85040', 0, TOP, W, LANES * LANE);
  for (let r = 0; r < FINISH; r += 2) box('#d86048', X0 + r * CELL, TOP, CELL, LANES * LANE);
  for (let l = 1; l < LANES; l++) for (let x = X0; x < LINE; x += 6) box('#f8c8a0', x, TOP + l * LANE - 1, 3, 1);
  for (let x = 0; x < 2; x++) for (let y = 0; y < (LANES * LANE) / 4; y++) box((x + y) % 2 ? '#ffffff' : '#141428', LINE + x * 4, TOP + y * 4, 4, 4);
  box('#2a8068', LINE + 8, TOP, W - LINE, LANES * LANE);
  box('#141428', 0, TOP + LANES * LANE, W, 8); box('#2a8068', 0, TOP + LANES * LANE + 1, W, 7);
  // the part that has folded up
  const before = s.step && !s.step.card ? Math.max(0, s.step.fold - 3) : s.fold;
  const edge = X0 + (before + (s.fold - before) * Math.min(1, s.t * 1.6)) * CELL;
  if (s.fold > 0) {
    box('#1c1c40', 0, TOP, edge, LANES * LANE);
    for (let y = 0; y < LANES * LANE; y += 6) box('#28285a', ((y / 6) % 2) * 6, TOP + y, Math.max(0, edge - 8), 3);
    box('#141428', edge - 7, TOP, 8, LANES * LANE); box('#983848', edge - 6, TOP, 6, LANES * LANE); box('#f0907a', edge - 5, TOP, 2, LANES * LANE);
  }
  // the mascots, furthest lane first
  const list = s.from.map((a) => {
    const b = s.step?.runners.find((r) => r.m === a.m) ?? a;
    return { a, b, notes: s.step?.notes.filter((n) => n.m === a.m).map((n) => n.what) ?? [] };
  }).sort((p, q) => p.b.lane - q.b.lane || p.b.pos - q.b.pos);
  for (const { a, b, notes } of list) {
    if (a.out) continue;
    const go = Math.max(0, Math.min(1, s.t)), moving = go > 0 && go < 1 && (a.pos !== b.pos || a.lane !== b.lane) && !a.place;
    // Off the track means off the picture; those already home wait on the grass.
    const at = (r: Runner) => ({ x: r.place && !r.out ? W - S + 1 : X0 + r.pos * CELL + CELL / 2 - S / 2, y: TOP + r.lane * LANE - 3 });
    const p = at(a), q = at(b);
    let x = p.x + (q.x - p.x) * go, y = p.y + (q.y - p.y) * go;
    let frame = moving ? Math.floor(now / 90) % 2 : 0, dir = go > 0.5 ? b.dir : a.dir;
    const knocked = notes.includes('trip') || notes.includes('bump') || notes.includes('out') || notes.includes('folded');
    if (notes.includes('up') ? go < 0.15 : a.down || (knocked && go > 0.6)) frame = 2;
    if (notes.includes('spin') && go < 1) dir = Math.floor(now / 90) % 2 ? 1 : -1;
    if (moving && frame !== 2) y -= Math.abs(Math.sin(go * Math.PI * Math.max(1, Math.abs(b.pos - a.pos)))) * 4;
    if (b.out && go > 0.6) { const f = (go - 0.6) / 0.4; if (f >= 1) continue; y -= f * 70; x += Math.sin(f * 9) * 4; frame = Math.floor(now / 70) % 3; }
    if (b.place === 1 && !b.out && go >= 1) y -= Math.floor(now / 160) % 2 * 2;
    box('#14142855', x + 4, y + S - 1, 12, 2);
    c.save(); c.translate(Math.round(x) + (dir < 0 ? S : 0), Math.round(y)); c.scale(dir, 1);
    c.drawImage(imgs[a.m], frame * S, 0, S, S, 0, 0, S, S); c.restore();
    // stars over anyone who is down
    if (frame === 2 && !b.out) for (let i = 0; i < 3; i++) box('#f8d048', x + 9 + Math.cos(now / 160 + i * 2.1) * 7, y + 3 + Math.sin(now / 160 + i * 2.1) * 2, 2, 2);
  }
}

/** Redraws every frame from whatever `scene` says, so the picture always matches the shared clock. */
export function Track({ scene, label }: { scene: () => Scene; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const get = useRef(scene);
  get.current = scene;
  useEffect(() => {
    let raf = 0, live = true;
    void loadSheets().then((imgs) => {
      const c = ref.current?.getContext('2d');
      if (!c) return;
      const loop = () => { if (!live) return; draw(c, imgs, get.current(), performance.now()); raf = requestAnimationFrame(loop); };
      loop();
    });
    return () => { live = false; cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} className="track" width={W} height={H} role="img" aria-label={label} />;
}
