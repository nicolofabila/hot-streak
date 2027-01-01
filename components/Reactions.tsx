'use client';
import { useEffect, useRef, useState } from 'react';
import { EMOTES, REACT_GAP, type Emote, type View } from '@/lib/engine';
import { play } from './sound';

const NAMES: Record<Emote, string> = { laugh: 'Laugh', groan: 'Groan', shock: 'Shock', cry: 'Cry', rage: 'Rage', love: 'Love' };
type Send = (emote: Emote) => void;

/** The six faces. One tap sends one. */
export function Emotes({ send }: { send: Send }) {
  const [rest, setRest] = useState(false);
  useEffect(() => { if (!rest) return; const t = setTimeout(() => setRest(false), REACT_GAP + 100); return () => clearTimeout(t); }, [rest]);
  return <div className="emotes" role="group" aria-label="Reactions">{EMOTES.map((e) => (
    <button type="button" key={e} aria-label={NAMES[e]} disabled={rest} onClick={() => { setRest(true); send(e); }}><i style={{ backgroundImage: `url(/sprites/emote-${e}.png)` }} /></button>
  ))}</div>;
}

export function ReactTray({ send, close }: { send: Send; close: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    addEventListener('keydown', k, true);
    return () => removeEventListener('keydown', k, true);
  }, [close]);
  return <><button type="button" className="veil" aria-label="Close reactions" onClick={close} /><div className="tray"><Emotes send={(e) => { send(e); close(); }} /></div></>;
}

/** Pops each new reaction up beside whoever sent it. */
export function useReactions(view: View | null) {
  const seen = useRef<number | null>(null);
  const list = view?.reacts ?? [], lastId = list.at(-1)?.id ?? 0, code = view?.code;
  useEffect(() => { seen.current = null; }, [code]);
  useEffect(() => {
    if (!view) return;
    const since = seen.current;
    seen.current = lastId;
    if (since === null || document.hidden) return;                        // old reactions are not news
    const fresh = list.filter((r) => r.id > since && view.now - r.at < 6000);
    fresh.forEach((r, i) => burst(r, view.players.findIndex((p) => p.id === r.who), view.players.length, i * 150));
    if (fresh.length) play(fresh.at(-1)!.emote);
  }, [code, lastId]); // eslint-disable-line react-hooks/exhaustive-deps
}

function burst(r: View['reacts'][number], seat: number, seats: number, delay: number) {
  const b = document.createElement('div');
  b.className = 'burst'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', `${r.name}: ${NAMES[r.emote]}`);
  for (const src of [`face-${r.face}`, `emote-${r.emote}`]) { const i = document.createElement('img'); i.src = `/sprites/${src}.png`; i.alt = ''; b.append(i); }
  document.body.append(b);
  const home = document.querySelector(`[data-id="${r.who}"]`)?.getBoundingClientRect();
  const w = b.offsetWidth, h = b.offsetHeight;
  const x = Math.max(4, Math.min(innerWidth - w - 4, (home ? home.left + home.width / 2 : innerWidth * (0.12 + (0.76 * (Math.max(0, seat) + 0.5)) / Math.max(1, seats))) - w / 2));
  const below = home && home.top < innerHeight / 2 && home.top < h * 1.5;  // no room above a player at the top
  const y = !home ? innerHeight * 0.66 : below ? home.bottom + 4 : home.top - h - 4;
  const drift = below ? h * 0.5 : -h;
  const at = (dy: number, scale: number) => `translate(${x}px, ${y + dy}px) scale(${scale})`;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { b.style.transform = at(0, 1); setTimeout(() => b.remove(), 2200); return; }
  b.animate([
    { transform: at(0, 0), opacity: 1 }, { transform: at(0, 1.35), opacity: 1, offset: 0.08 }, { transform: at(0, 1), opacity: 1, offset: 0.14 },
    { transform: at(drift * 0.4, 1), opacity: 1, offset: 0.75 }, { transform: at(drift, 1), opacity: 0 },
  ], { duration: 2400, delay, easing: 'steps(30)', fill: 'both' }).onfinish = () => b.remove();
}
