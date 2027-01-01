// Pure game rules. No I/O here: the clock and the randomness are passed in.
export const MASCOTS = ['bear', 'burger', 'king', 'dolphin'] as const;
export type Mascot = (typeof MASCOTS)[number];
export const NAMES: Record<Mascot, string> = { bear: 'Dozer', burger: 'Patty', king: 'Reggie', dolphin: 'Squeak' };
export type Level = 'easy' | 'hard';
export type Rng = () => number;

export const LANES = 4;
export const START = 3;
export const FINISH = 14;         // rows 0 to 13, then the line
/** Rows with a star in every lane. The line counts as the last one. */
export const STARS = [2, 6, 10];
export const RACES = 3;
export const PULLED = 3;          // cards set aside unseen on every pass through the pile
export const FOLD = 3;            // rows folded away on every reshuffle
export const PILE = 18;           // always, once everyone has added a card
/** With only two players, each has more to do. */
export const betsEach = (players: number) => (players === 2 ? 3 : 2);
export const handSize = (players: number) => (players === 2 ? 4 : 3);
export const MAX_PLAYERS = 9;
export const START_COINS = 10;
export const BOLD_LOSS = 5;
/** First, second and third place. The first ticket taken on a mascot is the best one. */
export const TICKETS: [number, number, number][] = [[10, 7, 5], [8, 5, 3], [6, 4, 2]];

export const NUDGE_MS = 60_000;
export const SUMMARY_MS = 60_000;
export const BOT_MS = 1500;
/** The race plays on every phone from one shared start time. */
export const INTRO_MS = 4500;
export const STEP_MS = 1700;
export const OUTRO_MS = 3500;

/* ---------- cards ---------- */

export type Kind = 'run' | 'back' | 'trip' | 'spin' | 'left' | 'right' | 'up' | 'star';
export const KINDS: Kind[] = ['run', 'back', 'left', 'right', 'spin', 'trip', 'up', 'star'];
export type Card = { m: Mascot | 'all'; k: Kind; n: number };

/** In every pile, so nobody starts without a hope. */
export const starters = (): Card[] => MASCOTS.map((m) => ({ m, k: 'run', n: 3 }));
/** The other 49 cards. */
export function otherCards(): Card[] {
  const out: Card[] = [];
  MASCOTS.forEach((m, i) => {
    for (const n of [1, 2, 2, 3, 4]) out.push({ m, k: 'run', n });
    out.push({ m, k: 'star', n: 0 });
    out.push({ m, k: 'back', n: 1 }, { m, k: 'trip', n: 0 }, { m, k: 'spin', n: 0 }, { m, k: 'up', n: 0 }, { m, k: i % 2 ? 'left' : 'right', n: 1 });
  });
  out.push({ m: 'all', k: 'run', n: 1 }, { m: 'all', k: 'run', n: 2 }, { m: 'all', k: 'trip', n: 0 }, { m: 'all', k: 'spin', n: 0 }, { m: 'all', k: 'up', n: 0 });
  return out;
}

export const cardText = (c: Card) => {
  const who = c.m === 'all' ? 'Everyone' : NAMES[c.m];
  return `${who} ${{ run: `runs ${c.n}`, back: `backs up ${c.n}`, trip: 'trips', up: 'recovers', star: 'dashes to a star', spin: 'turns around', left: 'veers left', right: 'veers right' }[c.k]}`;
};

/* ---------- the race ---------- */

export type Runner = { m: Mascot; lane: number; pos: number; dir: 1 | -1; down: boolean; out: boolean; place: number };
export type Note = { m: Mascot; what: 'trip' | 'up' | 'bump' | 'out' | 'folded' | 'finish' | 'spin' };
export type Step = { card: Card | null; runners: Runner[]; notes: Note[]; fold: number };
export type Result = { steps: Step[]; order: Mascot[]; lineup: Runner[]; pile: Card[] };

export function shuffle<T>(a: T[], rng: Rng): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const pick = <T,>(a: readonly T[], rng: Rng) => a[Math.floor(rng() * a.length)];
const active = (r: Runner) => !r.place;

export function lineUp(rng: Rng): Runner[] {
  return shuffle([...MASCOTS], rng).map((m, i) => ({ m, lane: i, pos: START, dir: 1 as const, down: false, out: false, place: 0 }));
}

/** Finishers fill the podium from the top. Anyone knocked out takes the lowest spot still open. */
function home(runners: Runner[], r: Runner) { r.place = runners.filter((q) => q.place && !q.out).length + 1; r.pos = FINISH; r.down = false; r.dir = 1; }
function knockOut(runners: Runner[], r: Runner) { r.place = MASCOTS.length - runners.filter((q) => q.out).length; r.out = true; }

/** How far to the next star the way this runner is facing. None left means staying put. */
export function toStar(r: Runner): number {
  const ahead = r.dir > 0 ? [...STARS, FINISH].find((q) => q > r.pos) : STARS.findLast((q) => q < r.pos);
  return ahead === undefined ? 0 : Math.abs(ahead - r.pos);
}

/** Plays one card. Changes the runners it is given. */
export function playCard(runners: Runner[], card: Card, fold: number): Note[] {
  const notes: Note[] = [];
  const out = (r: Runner) => { knockOut(runners, r); notes.push({ m: r.m, what: 'out' }); };
  /** One space at a time, because running through someone hits them too. */
  const go = (r: Runner, steps: number, dir: number, side = 0) => {
    for (let i = 0; i < steps; i++) {
      r.pos += dir; r.lane += side;
      if (r.pos >= FINISH && r.lane >= 0 && r.lane < LANES) { home(runners, r); notes.push({ m: r.m, what: 'finish' }); return; }
      if (r.pos < fold || r.lane < 0 || r.lane >= LANES) { out(r); return; }
      for (const q of runners) {
        if (q === r || !active(q) || q.lane !== r.lane || q.pos !== r.pos) continue;
        if (q.down) out(q); else { q.down = true; notes.push({ m: q.m, what: 'bump' }); }
      }
    }
  };
  // Shared cards are resolved from the front, so nobody is hit by someone they were ahead of for no reason.
  const who = runners.filter((r) => active(r) && (card.m === 'all' || card.m === r.m)).sort((a, b) => b.pos - a.pos || a.lane - b.lane);
  for (const r of who) {
    if (!active(r)) continue;                  // knocked out earlier on this same card
    if (card.k === 'trip') {
      if (r.down) out(r); else { r.down = true; notes.push({ m: r.m, what: 'trip' }); }
    } else if (card.k === 'spin') { r.dir = r.dir === 1 ? -1 : 1; notes.push({ m: r.m, what: 'spin' }); }
    else if (card.k === 'left' || card.k === 'right') go(r, 1, r.dir, (card.k === 'left' ? -1 : 1) * r.dir);
    else if (card.k === 'up') { if (r.down || r.dir < 0) { r.down = false; r.dir = 1; notes.push({ m: r.m, what: 'up' }); } }
    else if (card.k === 'star') go(r, Math.min(toStar(r), r.down ? 1 : FINISH), r.dir);
    else go(r, r.down ? 1 : card.n, card.k === 'back' ? -r.dir : r.dir);     // the fallen can only crawl
  }
  return notes;
}

/** Runs a whole race: once through the pile, then the track folds up behind them, the pile is shuffled and it goes round again. */
export function runRace(pile: Card[], lineup: Runner[], rng: Rng, keep = true): Result {
  const runners = lineup.map((r) => ({ ...r }));
  const steps: Step[] = [];
  let fold = 0;
  const add = (card: Card | null, notes: Note[]) => { steps.push({ card, notes, fold, runners: keep ? runners.map((r) => ({ ...r })) : [] }); };
  /** With one spot left, whoever is still running takes it. */
  const over = (notes: Note[]) => {
    const left = runners.filter(active);
    if (left.length > 1) return false;
    if (left.length) { home(runners, left[0]); notes.push({ m: left[0].m, what: 'finish' }); }
    return true;
  };
  for (let done = false; !done;) {
    for (const card of shuffle(pile.slice(), rng).slice(PULLED)) {
      if (card.m !== 'all' && !active(runners.find((r) => r.m === card.m)!)) continue;   // already home or out
      const notes = playCard(runners, card, fold);
      done = over(notes);
      add(card, notes);
      if (done) break;
    }
    if (done) break;
    fold += FOLD;
    const notes: Note[] = [];
    for (const r of runners.filter((q) => active(q) && q.pos < fold).sort((a, b) => a.pos - b.pos)) { knockOut(runners, r); notes.push({ m: r.m, what: 'folded' }); }
    done = over(notes);
    add(null, notes);
  }
  return { steps, lineup, pile, order: runners.sort((a, b) => a.place - b.place).map((r) => r.m) };
}

/* ---------- side bets ---------- */

const count = (r: Result, ...what: Note['what'][]) => r.steps.reduce((a, s) => a + s.notes.filter((n) => what.includes(n.what)).length, 0);
const beats = (r: Result, a: Mascot, b: Mascot) => r.order.indexOf(a) < r.order.indexOf(b);
export const PROPS = {
  folded: { text: 'The fold catches someone', test: (r: Result) => count(r, 'folded') > 0 },
  out1: { text: 'Someone is knocked out', test: (r: Result) => count(r, 'folded', 'out') > 0 },
  out2: { text: 'Two or more are knocked out', test: (r: Result) => count(r, 'folded', 'out') > 1 },
  bump: { text: 'Someone is bowled over', test: (r: Result) => count(r, 'bump') > 0 },
  long: { text: 'The pile is shuffled twice', test: (r: Result) => r.steps.filter((s) => !s.card).length > 1 },
  clean: { text: 'The winner never falls', test: (r: Result) => !r.steps.some((s) => s.notes.some((n) => n.m === r.order[0] && (n.what === 'trip' || n.what === 'bump'))) },
  spin: { text: 'The winner turned around', test: (r: Result) => r.steps.some((s) => s.notes.some((n) => n.m === r.order[0] && n.what === 'spin')) },
  twice: { text: 'Two finish on the same card', test: (r: Result) => r.steps.some((s) => s.notes.filter((n) => n.what === 'finish').length > 1) },
  falls: { text: 'There are four falls or more', test: (r: Result) => count(r, 'trip', 'bump') > 3 },
  lane: { text: 'The winner started in an outside lane', test: (r: Result) => [0, LANES - 1].includes(r.lineup.find((x) => x.m === r.order[0])!.lane) },
  duel1: { text: 'Dozer beats Patty', test: (r: Result) => beats(r, 'bear', 'burger') },
  duel2: { text: 'Reggie beats Squeak', test: (r: Result) => beats(r, 'king', 'dolphin') },
};
export type PropId = keyof typeof PROPS;
export type Prop = { id: PropId; yes: number; no: number };

/* ---------- rooms ---------- */

export type Player = {
  id: string; token: string; name: string; tag: string; bot: Level | null;
  coins: number; ready: boolean; face: number; hand: Card[]; slip: number | null;
};
export type BetOn = { on: Mascot } | { prop: PropId; yes: boolean };
export type Bet = { owner: string; bold: boolean; double: boolean; pays: number[] } & BetOn;
export type SummaryRow = { id: string; bets: { bet: Bet; won: number }[]; total: number; coins: number };
export type ChatLine = { id: number; who: string; name: string; face: number; text: string; at: number };
export const CHAT_MAX = 80;
export const EMOTES = ['laugh', 'groan', 'shock', 'cry', 'rage', 'love'] as const;
export type Emote = (typeof EMOTES)[number];
export type Reaction = { id: number; who: string; name: string; face: number; emote: Emote; at: number };
export const REACT_GAP = 700;
export type State = {
  v: number; code: string; phase: 'lobby' | 'bet' | 'slip' | 'race' | 'summary' | 'over'; host: string;
  timer: 0 | 30 | 60; players: Player[]; first: number; turnAt: number; phaseAt: number; race: number;
  pile: Card[]; lineup: Runner[]; props: Prop[]; bets: Bet[]; result: Result | null;
  summary: SummaryRow[] | null; chat: ChatLine[]; reacts: Reaction[];
};
export type Action =
  | { type: 'addBot'; level: Level } | { type: 'remove'; id: string } | { type: 'timer'; value: 0 | 30 | 60 } | { type: 'start' }
  | { type: 'bet'; on?: Mascot; prop?: PropId; yes?: boolean; bold: boolean; double?: number }
  | { type: 'slip'; card: number }
  | { type: 'chat'; text: string } | { type: 'react'; emote: Emote }
  | { type: 'ready' } | { type: 'nudge' } | { type: 'again' } | { type: 'leave' };

export class GameError extends Error {}
const fail = (m: string): never => { throw new GameError(m); };

export function cleanName(raw: unknown): string {
  return String(raw ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8).trim();
}
/** Three-character label used where a full name does not fit. Always unique in the room. */
function makeTag(name: string, players: Player[]): string {
  const taken = new Set(players.map((p) => p.tag));
  const base = name.replace(/ /g, '');
  const plain = /^BOT\d$/.test(base) ? 'B' + base[3] : base.slice(0, 3);
  if (!taken.has(plain)) return plain;
  for (let i = 2; ; i++) { const t = base.slice(0, 2) + i; if (!taken.has(t)) return t; }
}
const newPlayer = (id: string, token: string, name: string, players: Player[], bot: Level | null): Player => ({
  id, token, name, tag: makeTag(name, players), bot, coins: START_COINS, ready: false, hand: [], slip: null,
  face: Array.from({ length: MAX_PLAYERS }, (_, i) => i).find((i) => !players.some((q) => q.face === i)) ?? 0,
});

export function createRoom(code: string, id: string, token: string, rawName: unknown, now: number): State {
  const name = cleanName(rawName) || fail('Enter a name first');
  return {
    v: 0, code, phase: 'lobby', host: id, timer: 60, players: [newPlayer(id, token, name, [], null)], first: 0,
    turnAt: now, phaseAt: now, race: 0, pile: [], lineup: [], props: [], bets: [], result: null, summary: null, chat: [], reacts: [],
  };
}
export function joinRoom(s: State, id: string, token: string, rawName: unknown) {
  const name = cleanName(rawName) || fail('Enter a name first');
  if (s.phase !== 'lobby') fail('That game has already started');
  if (s.players.length >= MAX_PLAYERS) fail('That room is full');
  if (s.players.some((p) => p.name === name)) fail('That name is taken in this room');
  s.players.push(newPlayer(id, token, name, s.players, null));
}

/** A race as anyone could imagine it: the open pile plus one unknown card from each player. */
function imagine(s: Pick<State, 'pile' | 'lineup' | 'players'>, rng: Rng, known: Card[] = []): Result {
  const cards = otherCards();
  const unknown = Array.from({ length: Math.max(0, s.players.length - known.length) }, () => pick(cards, rng));
  return runRace([...s.pile, ...known, ...unknown], s.lineup, rng, false);
}

/** Likelier answers pay less. */
const price = (p: number) => Math.max(4, Math.min(15, Math.round(4 / Math.max(p, 0.01))));

function startRace(s: State, now: number, rng: Rng) {
  const n = s.players.length;
  if (!s.race) {
    const cards = shuffle(otherCards(), rng);
    for (const p of s.players) p.hand = cards.splice(0, handSize(n));
    s.pile = [...starters(), ...cards.splice(0, PILE - MASCOTS.length - n)];
  } else {
    // The same pile goes on to the next race. Everyone draws one card out of it, then adds one back after betting.
    s.pile = shuffle(s.result!.pile, rng);
    for (const p of s.players) p.hand.push(s.pile.pop()!);
  }
  const order = (c: Card) => [...MASCOTS, 'all'].indexOf(c.m) * 100 + KINDS.indexOf(c.k) * 10 + c.n;
  s.pile.sort((a, b) => order(a) - order(b));
  for (const p of s.players) { p.slip = null; p.ready = false; }
  s.lineup = lineUp(rng);
  const ids = shuffle(Object.keys(PROPS) as PropId[], rng).slice(0, 3);
  const N = 300, runs = Array.from({ length: N }, () => imagine(s, rng));
  s.props = ids.map((id) => { const p = runs.filter(PROPS[id].test).length / N; return { id, yes: price(p), no: price(1 - p) }; });
  Object.assign(s, { phase: 'bet', race: s.race + 1, bets: [], result: null, summary: null, turnAt: now, phaseAt: now });
  // The poorest player picks first, after a random start.
  if (s.race === 1) s.first = Math.floor(rng() * s.players.length);
  else { const low = Math.min(...s.players.map((p) => p.coins)); s.first = s.players.findIndex((p) => p.coins === low); }
}

/* ---------- playing ---------- */

const byId = (s: { players: Player[] }, id: string) => s.players.find((p) => p.id === id);

/** Whose turn it is to bet: once round the table, then back the other way. */
export function bettor(s: { players: { id: string }[]; first: number; bets: unknown[] }, n = s.bets.length): number {
  const c = s.players.length, lap = Math.floor(n / c), i = n % c;
  return (s.first + (lap % 2 ? c - 1 - i : i)) % c;
}
export const ticketsGone = (bets: Bet[], m: Mascot) => bets.filter((b) => 'on' in b && b.on === m).length;
export const nextTicket = (bets: Bet[], m: Mascot) => TICKETS[ticketsGone(bets, m)] ?? null;
export const propTaken = (bets: Bet[], id: PropId, yes: boolean) => bets.find((b) => 'prop' in b && b.prop === id && b.yes === yes);

/** [first, second, third, fourth] for a mascot, [right, wrong] for a side bet. */
export function payouts(base: number[], bold: boolean): number[] {
  if (base.length === 1) return bold ? [base[0] * 2, -BOLD_LOSS] : [base[0], 0];
  return bold ? [base[0] * 2, base[1], 0, -BOLD_LOSS] : [...base, 0];
}
export function betWins(b: Bet, r: Result): number {
  if ('on' in b) { const at = r.order.indexOf(b.on); return b.pays[at]; }
  return b.pays[PROPS[b.prop].test(r) === b.yes ? 0 : 1];
}

function placeBet(s: State, p: Player, a: Action & { type: 'bet' }, now: number) {
  const bold = a.bold === true, owner = p.id, double = false;
  if (a.on !== undefined) {
    if (!MASCOTS.includes(a.on)) fail('Unknown mascot');
    const t = nextTicket(s.bets, a.on) ?? fail('No tickets left on that mascot');
    s.bets.push({ owner, on: a.on, bold, double, pays: payouts(t, bold) });
  } else {
    const q = s.props.find((x) => x.id === a.prop) ?? fail('Unknown bet');
    const yes = a.yes === true;
    if (propTaken(s.bets, q.id, yes)) fail('Someone already took that side');
    s.bets.push({ owner, prop: q.id, yes, bold, double, pays: payouts([yes ? q.yes : q.no], bold) });
  }
  const mine = s.bets.filter((b) => b.owner === owner);
  if (s.race === RACES && mine.length === betsEach(s.players.length)) {
    // In the last race, everyone doubles the winnings on one of their tickets.
    const d = mine[a.double ?? mine.length - 1] ?? mine[mine.length - 1];
    d.double = true; d.pays = d.pays.map((n) => (n > 0 ? n * 2 : n));
  }
  s.turnAt = now;
  if (s.bets.length >= s.players.length * betsEach(s.players.length)) { s.phase = 'slip'; s.phaseAt = now; }
}

function slipCard(s: State, p: Player, i: number, now: number, rng: Rng) {
  if (!Number.isInteger(i) || !p.hand[i]) fail('Unknown card');
  if (p.slip !== null) fail('Your card is already in');
  p.slip = i;
  if (s.players.some((q) => q.slip === null)) return;
  s.result = runRace([...s.pile, ...s.players.map((q) => q.hand.splice(q.slip!, 1)[0])], s.lineup, rng);
  s.phase = 'race'; s.phaseAt = now;
}

export const raceLength = (r: Result) => INTRO_MS + r.steps.length * STEP_MS + OUTRO_MS;

function finishRace(s: State, now: number) {
  s.summary = s.players.map((p) => {
    const bets = s.bets.filter((b) => b.owner === p.id).map((bet) => ({ bet, won: betWins(bet, s.result!) }));
    const before = p.coins;
    p.coins = Math.max(0, p.coins + bets.reduce((a, b) => a + b.won, 0));
    p.ready = !!p.bot;
    return { id: p.id, bets, total: p.coins - before, coins: p.coins };
  }).sort((a, b) => b.coins - a.coins);
  s.phase = 'summary'; s.phaseAt = now;
}
function moveOn(s: State, now: number, rng: Rng) {
  if (s.race >= RACES) { s.phase = 'over'; s.phaseAt = now; } else startRace(s, now, rng);
}

function leave(s: State, p: Player, now: number, rng: Rng) {
  if (s.phase === 'lobby') s.players = s.players.filter((q) => q !== p);
  else { p.bot = 'easy'; p.token = ''; p.ready = true; }
  if (s.host === p.id) s.host = s.players.find((q) => !q.bot)?.id ?? '';
  if (s.phase === 'summary' && s.host && s.players.every((q) => q.ready)) moveOn(s, now, rng);
}

export function act(s: State, playerId: string, a: Action, now: number, rng: Rng) {
  const p = byId(s, playerId) ?? fail('You are not in this room');
  const hostOnly = () => { if (s.host !== p.id) fail('Only the host can do that'); };
  const lobbyOnly = () => { if (s.phase !== 'lobby') fail('The game has already started'); };
  switch (a.type) {
    case 'addBot': {
      hostOnly(); lobbyOnly();
      if (a.level !== 'easy' && a.level !== 'hard') fail('Unknown bot');
      if (s.players.length >= MAX_PLAYERS) fail('The room is full');
      let i = 1; while (s.players.some((q) => q.name === `BOT ${i}` || q.id === `b${i}`)) i++;
      s.players.push(newPlayer(`b${i}`, '', `BOT ${i}`, s.players, a.level));
      return;
    }
    case 'remove': {
      hostOnly();
      const q = byId(s, a.id) ?? fail('No such player');
      if (q.id === p.id) fail('Use leave instead');
      if (s.phase !== 'lobby' && q.bot) fail('That is already a bot');
      leave(s, q, now, rng);
      return;
    }
    case 'timer':
      hostOnly(); lobbyOnly();
      if (![0, 30, 60].includes(a.value)) fail('Unknown timer');
      s.timer = a.value; return;
    case 'start':
      hostOnly(); lobbyOnly();
      if (s.players.length < 2) fail('Add a bot or wait for a friend');
      for (const q of s.players) q.coins = START_COINS;
      s.race = 0;
      startRace(s, now, rng);
      return;
    case 'leave': leave(s, p, now, rng); return;
    case 'chat': {
      const text = typeof a.text === 'string' ? [...a.text.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim()].slice(0, CHAT_MAX).join('') : '';
      if (!text) fail('Write a message first');
      if (s.chat.some((c) => c.who === p.id && now - c.at < 700)) fail('One message at a time');
      s.chat = [...s.chat, { id: (s.chat.at(-1)?.id ?? 0) + 1, who: p.id, name: p.name, face: p.face, text, at: now }].slice(-40);
      return;
    }
    case 'react':
      if (!EMOTES.includes(a.emote)) fail('Unknown reaction');
      if (s.reacts.some((r) => r.who === p.id && now - r.at < REACT_GAP)) fail('One reaction at a time');
      s.reacts = [...s.reacts, { id: (s.reacts.at(-1)?.id ?? 0) + 1, who: p.id, name: p.name, face: p.face, emote: a.emote, at: now }].slice(-20);
      return;
    case 'bet':
      if (s.phase !== 'bet') fail('Betting is closed');
      if (s.players[bettor(s)].id !== p.id) fail('It is not your turn');
      placeBet(s, p, a, now);
      return;
    case 'slip':
      if (s.phase !== 'slip') fail('You cannot add a card now');
      slipCard(s, p, a.card, now, rng);
      return;
    case 'ready':
      if (s.phase !== 'summary') return;
      p.ready = true;
      if (s.players.every((q) => q.ready)) moveOn(s, now, rng);
      return;
    case 'again':
      if (s.phase !== 'over') return;
      // Anyone who left mid-game was being played by a bot: free their seat.
      s.players = s.players.filter((q) => !q.bot || q.id.startsWith('b'));
      s.phase = 'lobby'; s.phaseAt = now; s.summary = null; s.result = null; s.bets = [];
      return;
    case 'nudge':
      if ((s.phase !== 'bet' && s.phase !== 'slip') || now - Math.max(s.turnAt, s.phaseAt) < NUDGE_MS) fail('Give them a little longer');
      autoPlay(s, now, rng);
      return;
    default: fail('Unknown action');
  }
}

/** Plays for whoever is holding things up. */
function autoPlay(s: State, now: number, rng: Rng) {
  if (s.phase === 'bet') { const p = s.players[bettor(s)]; placeBet(s, p, chooseBet(s, p, rng), now); }
  else for (const p of s.players) if (p.slip === null) slipCard(s, p, chooseSlip(s, p, rng), now, rng);
}

/** Moves the room on when nobody has to tap: bots, timers, the race itself and the summary. */
export function tick(s: State, now: number, rng: Rng): boolean {
  const limit = s.timer ? s.timer * 1000 + 1500 : Infinity;
  if (s.phase === 'bet') {
    if (now - s.turnAt < (s.players[bettor(s)].bot ? BOT_MS : limit)) return false;
    autoPlay(s, now, rng);
    return true;
  }
  if (s.phase === 'slip') {
    if (now - s.phaseAt >= limit) { autoPlay(s, now, rng); return true; }
    const bots = s.players.filter((p) => p.bot && p.slip === null);
    for (const p of bots) slipCard(s, p, chooseSlip(s, p, rng), now, rng);
    return bots.length > 0;
  }
  if (s.phase === 'race' && now - s.phaseAt >= raceLength(s.result!)) { finishRace(s, now); return true; }
  if (s.phase === 'summary' && now - s.phaseAt > SUMMARY_MS) { moveOn(s, now, rng); return true; }
  return false;
}

/* ---------- bots ---------- */

type BetAction = Action & { type: 'bet' };
export function openBets(s: Pick<State, 'bets' | 'props'>): BetAction[] {
  const out: BetAction[] = [];
  for (const bold of [false, true]) {
    for (const on of MASCOTS) if (nextTicket(s.bets, on)) out.push({ type: 'bet', on, bold });
    for (const q of s.props) for (const yes of [true, false]) if (!propTaken(s.bets, q.id, yes)) out.push({ type: 'bet', prop: q.id, yes, bold });
  }
  return out;
}
function asBet(s: State, a: BetAction): Bet {
  if (a.on) return { owner: '', on: a.on, bold: a.bold, double: false, pays: payouts(nextTicket(s.bets, a.on)!, a.bold) };
  const q = s.props.find((x) => x.id === a.prop)!;
  return { owner: '', prop: q.id, yes: !!a.yes, bold: a.bold, double: false, pays: payouts([a.yes ? q.yes : q.no], a.bold) };
}

export function chooseBet(s: State, p: Player, rng: Rng): BetAction {
  const open = openBets(s);
  if (p.bot !== 'hard') {
    const bold = rng() < 0.25;
    return pick(open.filter((a) => a.bold === bold), rng);
  }
  const runs = Array.from({ length: 300 }, () => imagine(s, rng));
  const worth = open.map((a) => { const b = asBet(s, a); return runs.reduce((t, r) => t + betWins(b, r), 0) / runs.length + rng() * 0.3; });
  return open[worth.indexOf(Math.max(...worth))];
}
export function chooseSlip(s: State, p: Player, rng: Rng): number {
  if (p.bot !== 'hard') return Math.floor(rng() * p.hand.length);
  const mine = s.bets.filter((b) => b.owner === p.id);
  const worth = p.hand.map((c) => {
    let t = 0;
    for (let i = 0; i < 150; i++) { const r = imagine(s, rng, [c]); for (const b of mine) t += betWins(b, r); }
    return t;
  });
  return worth.indexOf(Math.max(...worth));
}

/* ---------- what each player may see ---------- */

export type PublicPlayer = Omit<Player, 'token' | 'hand' | 'slip'> & { slipped: boolean };
export type View = Omit<State, 'players'> & { you: string; now: number; hand: Card[]; slip: number | null; players: PublicPlayer[] };
export function viewFor(s: State, id: string, now: number): View {
  const me = byId(s, id);
  // The final pile holds the cards people added, so it stays on the server.
  const result = s.result && { ...s.result, pile: [] };
  return {
    ...s, result, you: id, now, hand: me?.hand ?? [], slip: me?.slip ?? null,
    players: s.players.map(({ token: _t, hand: _h, slip, ...p }) => ({ ...p, slipped: slip !== null })),
  };
}
