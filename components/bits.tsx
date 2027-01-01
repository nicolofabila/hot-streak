'use client';
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { BOLD_LOSS, cardText, NAMES, PROPS, TICKETS, type Bet, type Card, type Mascot } from '@/lib/engine';

type Tone = 'gold' | 'cream' | 'dark' | 'teal' | 'red';
export function Btn({ tone = 'gold', sub, children, className = '', ...rest }: { tone?: Tone; sub?: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`btn ${tone} ${className}`} {...rest}><b>{children}</b>{sub && <span>{sub}</span>}</button>;
}
export const Coin = () => <i className="coin" aria-label="coins" />;
/* eslint-disable @next/next/no-img-element */
export const Pic = ({ m, className = '' }: { m: Mascot; className?: string }) => <img className={`pic ${className}`} src={`/sprites/${m}-card.png`} alt={NAMES[m]} />;
/** The player's character, or a robot for a bot. */
export const Face = ({ p }: { p?: { face?: number; bot?: unknown } }) => <img className="face" src={`/sprites/${p?.bot ? 'bot' : 'face'}-${p?.face ?? 0}.png`} alt="" />;
export const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Card symbols, drawn on a 7 by 7 grid. */
const ICONS: Partial<Record<Card['k'], string>> = {
  trip: '#.....# .#...#. ..#.#.. ...#... ..#.#.. .#...#. #.....#',
  spin: '..#.... .#####. ..#...# ......# #...#.. .#####. ....#..',
  left: '...#... ..###.. .#####. ...#... ...#... ...#### .......',
  right: '....... ...#### ...#... ...#... .#####. ..###.. ...#...',
  star: '...#... ...#... ####### .#####. ..###.. .##.##. .#...#.',
  up: '...#... ..###.. .#####. ...#... ...#... ####### .......',
};
export function CardFace({ c, big }: { c: Card; big?: boolean }) {
  const icon = ICONS[c.k];
  return (
    <span className={`pc ${c.m} ${big ? 'big' : ''}`} role="img" aria-label={cardText(c)}>
      {c.m === 'all' ? <b className="all">ALL</b> : <Pic m={c.m} />}
      {icon ? <i className="sym"><svg viewBox="0 0 7 7" shapeRendering="crispEdges">{icon.split(' ').flatMap((r, y) => [...r].map((q, x) => q === '#' && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />))}</svg></i>
        : <b>{c.k === 'back' ? `-${c.n}` : `+${c.n}`}</b>}
    </span>
  );
}

/** One placed bet: what it is on and whether it is bold or doubled. */
export function Ticket({ b, state = '' }: { b: Bet; state?: string }) {
  const name = 'on' in b ? NAMES[b.on] : `${PROPS[b.prop].text}: ${b.yes ? 'yes' : 'no'}`;
  return (
    <span className={`tick ${'on' in b ? b.on : 'prop'} ${b.bold ? 'bold' : ''} ${state}`} title={name} role="img" aria-label={`${name}${b.bold ? ', bold' : ''}${b.double ? ', doubled' : ''}, pays ${b.pays[0]}`}>
      {'on' in b ? <Pic m={b.on} /> : <em>{b.yes ? 'Yes' : 'No'}</em>}<b>{b.pays[0]}</b>{b.double && <i>x2</i>}
    </span>
  );
}

export function Sheet({ title, close, children, label = 'Close' }: { title: string; close: () => void; children: ReactNode; label?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [close]);
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <h2>{title}</h2>
      <div className="scroll">{children}</div>
      <Btn onClick={close} autoFocus>{label}</Btn>
    </div>
  );
}

const Row = ({ c, children }: { c: Card; children: ReactNode }) => <p className="ex"><CardFace c={c} /><span>{children}</span></p>;
export function Rules() {
  return (
    <div className="rules">
      <p>Four clumsy mascots, three races. Bet on who stays upright. Most coins at the end wins.</p>
      <h3>1. Bet</h3>
      <p>Everyone starts with 10 coins. Take one ticket each around the table, then again in reverse. The poorest player goes first.</p>
      <p><b>Mascots.</b> A ticket pays for 1st, 2nd or 3rd. The first one taken on a mascot pays {TICKETS[0].join(', ')}. Later ones pay less.</p>
      <p><b>Side bets.</b> Answer yes or no. Only one player can take each side.</p>
      <p><b>Safe or bold.</b> Safe never loses coins. Bold doubles the top prize, but costs {BOLD_LOSS} if you are wrong, and a bold mascot pays nothing for 3rd.</p>
      <h3>2. Sneak in a card</h3>
      <p>The pile is open for all to see. Once the bets are in, everyone secretly adds one card from their hand, making 18.</p>
      <h3>3. Race</h3>
      <p>Three cards are set aside unseen. The rest are turned over one at a time.</p>
      <Row c={{ m: 'bear', k: 'run', n: 3 }}>Run that many spaces.</Row>
      <Row c={{ m: 'dolphin', k: 'star', n: 0 }}>Dash to the next star the way you are facing. Past the last star, that means the finish line. With no star ahead, stay put.</Row>
      <Row c={{ m: 'burger', k: 'back', n: 1 }}>Step back, still facing the same way.</Row>
      <Row c={{ m: 'king', k: 'left', n: 1 }}>Veer one lane over while moving 1 ahead.</Row>
      <Row c={{ m: 'dolphin', k: 'spin', n: 0 }}>Turn around. Now running goes the wrong way.</Row>
      <Row c={{ m: 'bear', k: 'trip', n: 0 }}>Fall over. The fallen crawl 1 space at a time, whatever the card says.</Row>
      <Row c={{ m: 'burger', k: 'up', n: 0 }}>Recover: get back up and face the right way.</Row>
      <Row c={{ m: 'all', k: 'run', n: 1 }}>Everyone does it, starting from the front.</Row>
      <p><b>Collisions.</b> Run into or through someone and they fall over.</p>
      <p><b>Knocked out.</b> Falling while already down, or leaving the track by the side or the back. They take the lowest podium spot still open.</p>
      <p><b>The fold.</b> When the pile runs out it is shuffled, three more are set aside, and the back of the track folds up. Anyone on it is out.</p>
      <h3>Next race</h3>
      <p>The same pile is used again. Everyone draws one card from it before betting. In the last race you double the winnings of one of your tickets.</p>
    </div>
  );
}
