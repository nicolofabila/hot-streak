'use client';
import { useEffect, type ReactNode } from 'react';
import type { View } from '@/lib/engine';
import { Btn, Coin, Face } from './bits';
import { play } from './sound';

export function Results({ view, again, leave, corner }: { view: View; again: () => void; leave: () => void; corner: ReactNode }) {
  const order = [...view.players].sort((a, b) => b.coins - a.coins);
  const rank = (coins: number) => order.findIndex((p) => p.coins === coins) + 1;      // ties share a place
  const winners = order.filter((p) => p.coins === order[0].coins);
  useEffect(() => play('finish'), []);
  return (
    <div className="results">
      <div className="line"><span className="dim">Final scores</span>{corner}</div>
      <div className="champs">{winners.map((p) => <span key={p.id}><img className="crown" src="/sprites/crown.png" alt="" /><Face p={p} /></span>)}</div>
      <h1>{winners.length > 1 ? 'It is a tie!' : winners[0].id === view.you ? 'You win!' : `${winners[0].name} wins!`}</h1>
      <ul className="rows scroll">{order.map((p) => (
        <li key={p.id} className={p.id === view.you ? 'me' : ''}><b>{rank(p.coins)}</b><Face p={p} /><span className="who">{p.id === view.you ? 'YOU' : p.name}</span><span className="sum"><Coin />{p.coins}</span></li>
      ))}</ul>
      <Btn onClick={again}>Play again</Btn>
      <button type="button" className="link" onClick={leave}>Leave room</button>
      <div className="confetti" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.25}s` }} />)}</div>
    </div>
  );
}
