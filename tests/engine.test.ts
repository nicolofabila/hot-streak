import { describe, expect, it } from 'vitest';
import * as e from '@/lib/engine';

/** Repeatable randomness. */
const seeded = (n: number) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
const R = (m: e.Mascot, lane: number, pos: number, more: Partial<e.Runner> = {}): e.Runner => ({ m, lane, pos, dir: 1, down: false, out: false, place: 0, ...more });
const C = (m: e.Card['m'], k: e.Kind, n = 0): e.Card => ({ m, k, n });

function room(players: number, seed = 1, level: e.Level = 'easy') {
  const rng = seeded(seed), s = e.createRoom('ABCD', 'p1', 't', 'Ann', 0);
  for (let i = 1; i < players; i++) e.act(s, 'p1', { type: 'addBot', level }, 0, rng);
  e.act(s, 'p1', { type: 'start' }, 0, rng);
  return { s, rng };
}

describe('cards', () => {
  it('53 in all, 18 in a race', () => {
    expect(e.starters().length + e.otherCards().length).toBe(53);
    for (let n = 2; n <= 9; n++) expect(room(n).s.pile.length + n).toBe(e.PILE);
  });
});

describe('moving', () => {
  it('running into or through someone knocks them down', () => {
    const r = [R('bear', 0, 3), R('burger', 0, 4), R('king', 0, 6), R('dolphin', 1, 5)];
    e.playCard(r, C('bear', 'run', 3), 0);
    expect(r.map((x) => x.down)).toEqual([false, true, true, false]);
    expect(r[0].pos).toBe(6);
  });
  it('a second knock is the end, and takes the lowest open spot', () => {
    const r = [R('bear', 0, 3), R('burger', 0, 4, { down: true }), R('king', 1, 6, { down: true }), R('dolphin', 2, 5)];
    e.playCard(r, C('bear', 'run', 1), 0);
    expect([r[1].out, r[1].place]).toEqual([true, 4]);
    e.playCard(r, C('king', 'trip'), 0);
    expect([r[2].out, r[2].place]).toEqual([true, 3]);
  });
  it('the fallen crawl until they get up', () => {
    const r = [R('burger', 0, 3, { down: true })];
    e.playCard(r, C('burger', 'run', 4), 0);
    expect([r[0].pos, r[0].down]).toEqual([4, true]);
    e.playCard(r, C('burger', 'spin'), 0);
    e.playCard(r, C('burger', 'up'), 0);
    expect([r[0].pos, r[0].down, r[0].dir]).toEqual([4, false, 1]);
  });
  it('turning round reverses everything, and off the back is out', () => {
    const r = [R('burger', 0, 3)];
    e.playCard(r, C('burger', 'spin'), 0);
    e.playCard(r, C('burger', 'back', 2), 0);
    expect(r[0].pos).toBe(5);
    e.playCard(r, C('burger', 'run', 3), 3);
    expect(r[0].out).toBe(true);
  });
  it('veering off the side is out', () => {
    const r = [R('burger', 0, 3), R('dolphin', 3, 3)];
    e.playCard(r, C('all', 'left'), 0);
    expect([r[0].out, r[1].out, r[1].lane]).toEqual([true, false, 2]);
  });
  it('a star card goes to the next star ahead, or nowhere', () => {
    const r = [R('burger', 0, 3)];
    e.playCard(r, C('burger', 'star'), 0);
    expect(r[0].pos).toBe(6);
    r[0].dir = -1;
    e.playCard(r, C('burger', 'star'), 0);
    e.playCard(r, C('burger', 'star'), 0);
    expect([r[0].pos, r[0].out]).toEqual([2, false]);
    Object.assign(r[0], { dir: 1, down: true });
    e.playCard(r, C('burger', 'star'), 0);
    expect(r[0].pos).toBe(3);                          // crawling
    Object.assign(r[0], { pos: 11, down: false });
    e.playCard(r, C('burger', 'star'), 0);
    expect(r[0].place).toBe(1);
  });
  it('crossing the line fills the podium from the top', () => {
    const r = [R('burger', 0, 13), R('dolphin', 1, 12)];
    e.playCard(r, C('all', 'run', 2), 0);
    expect(r.map((x) => x.place)).toEqual([1, 2]);
  });
});

it('every race ends with four different places', () => {
  const rng = seeded(7);
  for (let i = 0; i < 2000; i++) {
    const r = e.runRace([...e.starters(), ...e.shuffle(e.otherCards(), rng).slice(0, 14)], e.lineUp(rng), rng);
    expect(new Set(r.order).size).toBe(4);
    expect(r.steps.at(-1)!.runners.map((x) => x.place).sort()).toEqual([1, 2, 3, 4]);
  }
});

describe('betting', () => {
  it('goes round the table and back', () => {
    const s = { players: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], first: 1, bets: [] };
    expect([0, 1, 2, 3, 4, 5].map((n) => e.bettor(s, n))).toEqual([1, 2, 0, 0, 2, 1]);
  });
  it('safe never loses, bold can', () => {
    expect(e.payouts([10, 7, 5], false)).toEqual([10, 7, 5, 0]);
    expect(e.payouts([10, 7, 5], true)).toEqual([20, 7, 0, -5]);
    expect(e.payouts([4], true)).toEqual([8, -5]);
  });
  it('refuses the wrong player and a side that is taken', () => {
    const { s, rng } = room(3);
    s.first = 1;
    expect(() => e.act(s, 'p1', { type: 'bet', on: 'burger', bold: false }, 0, rng)).toThrow('not your turn');
    s.bets.push({ owner: 'b1', prop: s.props[0].id, yes: true, bold: false, double: false, pays: [4, 0] });
    s.first = 2;
    while (s.players[e.bettor(s)].id !== 'p1') s.first = (s.first + 1) % 3;
    expect(() => e.act(s, 'p1', { type: 'bet', prop: s.props[0].id, yes: true, bold: false }, 0, rng)).toThrow('already took');
  });
});

describe('whole games', () => {
  it.each([2, 3, 6, 9])('%d players get to the end', (n) => {
    for (let seed = 1; seed <= 15; seed++) {
      const { s, rng } = room(n, seed, seed > 13 ? 'hard' : 'easy');
      let now = 0, cards = -1;
      for (let guard = 0; s.phase !== 'over'; guard++) {
        expect(guard).toBeLessThan(500);
        now += 200_000;
        e.tick(s, now, rng);
        if (s.phase === 'race') {
          const all = s.result!.pile.length + s.players.reduce((a, p) => a + p.hand.length, 0);
          expect(s.result!.pile.length).toBe(e.PILE);
          if (cards >= 0) expect(all).toBe(cards);      // no card is ever lost or copied
          cards = all;
          expect(s.bets.length).toBe(n * e.betsEach(n));
          expect(s.bets.filter((b) => b.double).length).toBe(s.race === e.RACES ? n : 0);
        }
      }
      expect(s.race).toBe(3);
      expect(s.players.every((p) => p.coins >= 0)).toBe(true);
    }
  });
});

it('nobody is sent another player’s cards, tokens or the final pile', () => {
  const { s, rng } = room(3, 5);
  for (let now = 0; s.phase !== 'race'; now += 200_000) e.tick(s, now, rng);
  const v = e.viewFor(s, 'p1', 0), raw = JSON.stringify(v);
  expect(raw).not.toContain('token');
  expect(v.result!.pile).toEqual([]);
  expect(v.players.every((p) => !('hand' in p) && !('slip' in p))).toBe(true);
});

it('a player who leaves mid-game is played by a bot', () => {
  const { s, rng } = room(3, 2);
  e.act(s, 'p1', { type: 'leave' }, 0, rng);
  expect(s.players.find((p) => p.id === 'p1')!.bot).toBe('easy');
  expect(s.host).toBe('');
});
