'use client';
import { useEffect, useRef } from 'react';
import { FINISH, FOLD, LANES, MASCOTS, STARS, type Mascot, type Runner, type Step } from '@/lib/engine';

export const W = 390, H = 252;
const X0 = 18, CELL = 24, TOP = 72, LANE = 40, S = 56;
const LINE = X0 + FINISH * CELL, FOOT = TOP + LANES * LANE;
const SHIRTS = ['#e84838', '#ffc020', '#40b058', '#5888f0', '#f070a8', '#fffaf0', '#8860d0', '#f08028'];
const STAR = ['....kk....', '....wyk...', '...kwyk...', 'kkkkwykkkk', 'kwwwyyyyyk', '.kwyyyyyk.', '..kyyyyk..', '.kwyykyyk.', '.kyk..kyk.', '.kk....kk.'];
const SKINS = ['#f8d0a0', '#e0a070', '#a06840', '#704428'], HAIR = ['#3a2430', '#8a4a20', '#f0c050', '#58303c'];
const INK = '#2a1a2c';
/** A repeatable jumble, so the same fans sit in the same seats. */
const jumble = (n: number) => Math.abs(Math.floor(Math.sin(n * 12.9898) * 43758.5453));

let sheets: Promise<Record<Mascot, HTMLImageElement>> | null = null;
const loadSheets = () => (sheets ??= Promise.all(MASCOTS.map((m) => new Promise<[Mascot, HTMLImageElement]>((ok, no) => {
  const i = new Image(); i.onload = () => ok([m, i]); i.onerror = no; i.src = `/sprites/${m}.png`;
}))).then((a) => Object.fromEntries(a) as Record<Mascot, HTMLImageElement>));

/** What the track should look like right now: a move from one moment to the next, `t` from 0 to 1. */
export type Scene = { from: Runner[]; step: Step | null; fold: number; t: number; cheer: boolean };

function draw(c: CanvasRenderingContext2D, imgs: Record<Mascot, HTMLImageElement>, s: Scene, now: number) {
  const box = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  // sky, flags and the stand
  box('#78c8f0', 0, 0, W, H);
  for (let i = 0; i < 20; i++) { const y = 2 + Math.round(Math.sin((i / 20) * Math.PI * 4) ** 2 * 3), f = SHIRTS[i % 5]; for (let k = 0; k < 5; k++) box(f, i * 20 + 4 + k, y + k * 2 - 1, 10 - k * 2, 2); box(INK, i * 20, y - 2, 20, 1); }
  for (let row = 0; row < 3; row++) {
    const y0 = 20 + row * 13;
    box(row % 2 ? '#c8a078' : '#d8b48c', 0, y0 + 2, W, 20);
    for (let i = 0; i < 33; i++) {
      const n = jumble(i + row * 40), hop = s.cheer ? (Math.floor(now / 120) + n) % 3 === 0 : (Math.floor(now / 450) + n) % 11 === 0;
      if (n % 13 === 0) continue;                       // an empty seat
      const x = i * 12 - (row % 2) * 6 + (n % 3) - 1, y = y0 - (hop ? 4 : 0), skin = SKINS[(n >> 3) % 4], shirt = SHIRTS[(n >> 5) % 8];
      box(INK, x - 1, y + 8, 11, 12); box(shirt, x, y + 9, 9, 11); box('#00000028', x + 7, y + 9, 2, 11);
      box(INK, x + 1, y - 1, 7, 10); box(skin, x + 2, y + 1, 5, 7); box(HAIR[(n >> 7) % 4], x + 2, y, 5, n % 2 ? 2 : 3);
      box(INK, x + 3, y + 4, 1, 1); box(INK, x + 5, y + 4, 1, 1);
      if (hop) { box(skin, x - 2, y + 2, 2, 8); box(skin, x + 9, y + 2, 2, 8); box('#a03040', x + 3, y + 6, 3, 1); }
    }
  }
  // hoardings
  box(INK, 0, 59, W, 13);
  for (let i = 0; i < 7; i++) { const x = i * 56 - 1; box(['#ffc830', '#fffaf0', '#2c9a98'][i % 3], x + 1, 60, 54, 10); for (let k = 0; k < 5; k++) box(['#e0442c', '#5888f0', '#fffaf0'][i % 3], x + 8 + k * 8, 63 + (k % 2) * 2, 6, 3); }
  // the track
  box('#d85a40', 0, TOP, W, FOOT - TOP);
  for (let r = 0; r < FINISH; r += 2) box('#e06a4c', X0 + r * CELL, TOP, CELL, FOOT - TOP);
  for (let n = 0; n < 260; n++) box(n % 2 ? '#c44c36' : '#ee8060', jumble(n) % W, TOP + (jumble(n + 999) % (FOOT - TOP)), 2, 1);
  for (let l = 1; l < LANES; l++) box('#ffe8d0', 0, TOP + l * LANE - 1, LINE, 2);
  for (let r = 1; r < FINISH; r++) for (let l = 0; l < LANES; l++) box('#ffe8d0', X0 + r * CELL, TOP + l * LANE + LANE / 2 - 1, 1, 3);
  for (const r of STARS) for (let l = 0; l < LANES; l++) {
    const x = X0 + r * CELL + 2, y = TOP + l * LANE + 9, lit = s.step?.card?.k === 'star' && Math.floor(now / 150) % 2;
    STAR.forEach((row, j) => [...row].forEach((q, i) => { if (q !== '.') box(q === 'k' ? '#8c2c28' : lit ? '#ffffff' : q === 'y' ? '#ffd040' : '#ffec98', x + i * 2, y + j * 2, 2, 2); }));
  }
  box(INK, LINE - 1, TOP, 18, FOOT - TOP);
  for (let x = 0; x < 2; x++) for (let y = 0; y < (FOOT - TOP) / 8; y++) box((x + y) % 2 ? '#fffaf0' : INK, LINE + x * 8, TOP + y * 8, 8, 8);
  box('#48a850', LINE + 17, TOP, W - LINE, FOOT - TOP);
  box(INK, 0, FOOT, W, 2); box('#48a850', 0, FOOT + 2, W, H - FOOT); for (let x = 0; x < W; x += 48) box('#58b85c', x, FOOT + 2, 24, H - FOOT);
  // the part that has folded up: the mat's canvas underside, rolled over at the edge
  const before = s.step && !s.step.card ? Math.max(0, s.step.fold - FOLD) : s.fold;
  const edge = X0 + (before + (s.fold - before) * Math.min(1, s.t * 1.6)) * CELL;
  if (s.fold > 0) {
    box('#48a850', 0, TOP, edge, FOOT - TOP); for (let y = 0; y < FOOT - TOP; y += 16) box('#58b85c', 0, TOP + y, edge, 8);
    box('#00000030', edge - 28, TOP + 4, 32, FOOT - TOP - 2);
    box(INK, edge - 25, TOP - 2, 26, FOOT - TOP + 4);
    ['#a87850', '#d8b080', '#f0d0a0', '#e0b888', '#c09060', '#906040'].forEach((f, k) => box(f, edge - 24 + k * 4, TOP - 1, 4, FOOT - TOP + 2));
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
    const at = (r: Runner) => ({ x: r.place && !r.out ? W - S + 1 : X0 + r.pos * CELL + CELL / 2 - S / 2, y: TOP + r.lane * LANE + LANE - S - 1 });
    const p = at(a), q = at(b);
    let x = p.x + (q.x - p.x) * go, y = p.y + (q.y - p.y) * go;
    let frame = moving ? Math.floor(now / 70) % 4 : 4, dir = go > 0.5 ? b.dir : a.dir;
    const knocked = notes.includes('trip') || notes.includes('bump') || notes.includes('out') || notes.includes('folded');
    if (notes.includes('up') ? go < 0.15 : a.down || (knocked && go > 0.6)) frame = 5;
    if (notes.includes('spin') && go < 1) dir = Math.floor(now / 90) % 2 ? 1 : -1;
    if (moving && frame !== 5) y -= Math.abs(Math.sin(go * Math.PI * Math.max(1, Math.abs(b.pos - a.pos)))) * 6;
    if (b.out && go > 0.6) { const f = (go - 0.6) / 0.4; if (f >= 1) continue; y -= f * 150; x += Math.sin(f * 9) * 10; frame = Math.floor(now / 80) % 2 ? 5 : 1; }
    if (b.place === 1 && !b.out && go >= 1) y -= Math.floor(now / 160) % 2 * 4;
    box('#2a1a2c48', x + 12, TOP + b.lane * LANE + LANE - 4, 32, 4);
    c.save(); c.translate(Math.round(x), Math.round(y));
    c.drawImage(imgs[a.m], frame * S, 0, S, S, 0, 0, S, S); c.restore();
    // they all face the crowd, so anyone pointing the wrong way gets a sign
    if (dir < 0 && !b.out && !b.place) { const ax = Math.round(x) + 14, ay = Math.max(1, Math.round(y) - 13 - (Math.floor(now / 250) % 2) * 2); box(INK, ax, ay, 28, 13); box('#e0442c', ax + 1, ay + 1, 26, 11); for (let k = 0; k < 4; k++) box('#fffaf0', ax + 5 + k, ay + 6 - k, 1, 1 + k * 2); box('#fffaf0', ax + 9, ay + 5, 13, 3); }
    // stars over anyone who is down
    if (frame === 5 && !b.out) for (let i = 0; i < 3; i++) { const sx = x + 28 + Math.cos(now / 160 + i * 2.1) * 16, sy = y + 10 + Math.sin(now / 160 + i * 2.1) * 4; box(INK, sx - 2, sy - 1, 6, 4); box('#ffd840', sx - 1, sy, 4, 2); }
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
