'use client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  bettor, betsEach, BOLD_LOSS, cardText, INTRO_MS, MASCOTS, NAMES, nextTicket, NUDGE_MS, payouts, PROPS, propTaken, RACES, STEP_MS, TICKETS, ticketsGone,
  type Bet, type Mascot, type PropId, type Step, type View,
} from '@/lib/engine';
import type { Room } from './App';
import { Btn, CardFace, Coin, Face, Pic, Rules, Sheet, signed, Ticket } from './bits';
import { play, setSound, soundOn, type Tune } from './sound';
import { Track, type Scene } from './Track';

type Choice = { on: Mascot } | { prop: PropId; yes: boolean };
const CARD_TUNE = { run: 'run', back: 'back', trip: 'fall', spin: 'spin', left: 'veer', right: 'veer', up: 'up', star: 'star' } as const;
const ORD = ['1st', '2nd', '3rd', '4th'];

/** What a step sounds like, and what to shout about it. The result is only given away once it has been seen. */
function call(s: Step, seen: boolean): { tune: Tune; text: string } {
  if (!seen) return s.card ? { text: `${cardText(s.card)}!`, tune: CARD_TUNE[s.card.k] } : { text: 'The track folds up!', tune: 'fold' };
  const has = (w: string) => s.notes.filter((n) => n.what === w).map((n) => NAMES[n.m]);
  const list = (a: string[]) => a.join(' and ');
  const folded = has('folded'), out = has('out'), home = has('finish'), hit = has('bump');
  if (!s.card) return { tune: folded.length ? 'out' : 'fold', text: folded.length ? `The track eats ${list(folded)}!` : 'The track folds up!' };
  if (home.length) return { tune: 'finish', text: `${list(home)} ${home.length > 1 ? 'are' : 'is'} home!` };
  if (out.length) return { tune: 'out', text: `${list(out)} ${out.length > 1 ? 'are' : 'is'} out!` };
  if (hit.length) return { tune: 'fall', text: `${list(hit)} ${hit.length > 1 ? 'get' : 'gets'} flattened!` };
  return { text: `${cardText(s.card)}!`, tune: CARD_TUNE[s.card.k] };
}

export function Game({ view, room, corner }: { view: View; room: Room; corner: ReactNode }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [card, setCard] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'menu' | 'rules' | 'pile' | 'kick' | null>(null);
  const [looking, setLooking] = useState<string | null>(null);
  const [sound, setSoundState] = useState(true);
  const [, redraw] = useState(0);
  const close = useCallback(() => setSheet(null), []);
  const unlook = useCallback(() => setLooking(null), []);
  const now = () => Date.now() + room.skew;

  const { players, phase } = view;
  const turn = phase === 'bet' ? players[bettor(view)] : null;
  const mine = turn?.id === view.you;
  const me = players.find((p) => p.id === view.you);
  const steps = view.result?.steps ?? [];
  const racing = phase === 'race';
  /** Which card is showing: -1 before the first. Every phone works it out from the same start time. */
  const at = racing ? Math.min(steps.length - 1, Math.floor((now() - view.phaseAt - INTRO_MS) / STEP_MS)) : steps.length - 1;

  useEffect(() => { setSoundState(soundOn()); const t = setInterval(() => redraw((n) => n + 1), 200); return () => clearInterval(t); }, []);
  useEffect(() => { if (mine) play('turn'); setChoice(null); }, [mine, view.bets.length]);
  useEffect(() => { setCard(null); setSheet((s) => (s === 'pile' ? null : s)); if (phase === 'slip') play('turn'); }, [phase, view.race]);
  const seen = at >= 0 && now() - view.phaseAt - INTRO_MS - at * STEP_MS > 1000;
  useEffect(() => {
    if (!racing || at < 0) return;
    const before = call(steps[at], false), after = call(steps[at], true);
    if (!seen) play(before.tune); else if (after.text !== before.text) play(after.tune);
  }, [racing, at, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  const countdown = racing && at < 0 ? Math.min(3, Math.ceil((view.phaseAt + INTRO_MS - now()) / 1000)) : 0;
  useEffect(() => { if (countdown > 0) play('count'); }, [countdown]);
  const row = view.summary?.find((r) => r.id === view.you);
  useEffect(() => { if (phase === 'summary' && row) play(row.total > 0 ? 'won' : row.total < 0 ? 'lost' : 'coin'); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const scene = (): Scene => {
    if (!view.result || (phase !== 'race' && phase !== 'summary')) return { from: view.lineup, step: null, fold: 0, t: 0, cheer: false };
    const time = racing ? now() - view.phaseAt - INTRO_MS : Infinity;
    const i = Math.min(steps.length - 1, Math.floor(time / STEP_MS));
    if (i < 0) return { from: view.lineup, step: null, fold: 0, t: 0, cheer: true };
    // The card shows for a moment before anyone moves.
    const t = Math.max(0, Math.min(1, (time - i * STEP_MS - 450) / 900));
    return { from: i ? steps[i - 1].runners : view.lineup, step: steps[i], fold: steps[i].fold, t, cheer: steps[i].notes.length > 0 || i === steps.length - 1 };
  };

  const since = now() - Math.max(view.turnAt, view.phaseAt);
  const left = view.timer ? Math.max(0, Math.ceil(view.timer - since / 1000)) : null;
  const waiting = phase === 'slip' ? players.filter((p) => !p.slipped) : turn ? [turn] : [];
  const nudge = since > NUDGE_MS && !waiting.some((p) => p.bot || p.id === view.you) && <Btn tone="dark" disabled={room.busy} onClick={() => room.send({ type: 'nudge' })}>Play for them</Btn>;

  const seenPlaces = racing ? (at < 0 ? view.lineup : steps[Math.max(0, seen ? at : at - 1)]?.runners ?? view.lineup) : [];
  const head = { bet: mine ? 'Your bet' : `${turn?.name ?? ''} is betting`, slip: 'Sneak in a card', race: '', summary: '' }[phase as 'bet' | 'slip' | 'race' | 'summary'];

  return (
    <div className="game">
      <section className="stage">
        <header>
          <button type="button" className="menu-btn" aria-label="Menu" onClick={() => setSheet('menu')}><i /><i /><i /></button>
          <h1>Race {view.race}<em> of {RACES}</em></h1>{corner}
        </header>
        <div className={`chips n${Math.min(5, players.length > 5 ? Math.ceil(players.length / 2) : players.length)}`}>
          {players.map((p) => (
            <button key={p.id} type="button" data-id={p.id} className={`chip ${p.id === view.you ? 'me' : ''} ${turn?.id === p.id ? 'on' : ''}`} onClick={() => setLooking(p.id)} aria-label={`${p.name}, ${p.coins} coins`}>
              <Face p={p} /><span>{p.id === view.you ? 'YOU' : p.tag}<b>{p.coins}</b></span>{phase === 'slip' && p.slipped && <i className="done" />}
            </button>
          ))}
        </div>
        <div className="arena"><Track scene={scene} label={view.lineup.map((r) => `${NAMES[r.m]} in lane ${r.lane + 1}`).join(', ')} />
          {countdown > 0 && <div className="count" key={countdown}>{countdown}</div>}
          {left !== null && (phase === 'bet' || phase === 'slip') && left <= 15 && <div className="left">{left}</div>}
        </div>
      </section>

      <section className="panel">
        {head && <div className="line"><h2 className={mine || phase === 'slip' ? 'gold' : ''}>{head}</h2><button type="button" className="link" onClick={() => setSheet('pile')}>See pile</button></div>}

        {phase === 'bet' && <>
          <BetBoard view={view} free={!!mine && !room.busy} pick={(c) => { play('tap'); setChoice(c); }} />
          <div className="handrow"><span className="dim">Your<br />hand</span>{view.hand.map((c, i) => <CardFace key={i} c={c} />)}</div>
          {nudge}
        </>}

        {phase === 'slip' && <div className="slip">
          {view.slip === null ? <>
            <p className="dim">Pick one to add to the pile. Nobody will know it was you.</p>
            <div className="bigs">{view.hand.map((c, i) => <button key={i} type="button" aria-pressed={card === i} className={card === i ? 'on' : ''} onClick={() => { play('tap'); setCard(i); }}><CardFace c={c} big /></button>)}</div>
            <p className="say">{card !== null && view.hand[card] ? cardText(view.hand[card]) : ' '}</p>
            <MyBets view={view} />
            <Btn disabled={card === null || room.busy} onClick={() => room.send({ type: 'slip', card: card! })}>Add it</Btn>
          </> : <><p className="say">Your card is in</p><p className="dim">Waiting for {waiting.map((p) => p.name).join(', ')}</p><MyBets view={view} />{nudge}</>}
        </div>}

        {racing && <div className="racing">
          <div className="now">
            {at < 0 ? <><span className="backs"><i /><i /><i /></span><p className="say">Three cards set aside</p></>
              : <>{steps[at].card ? <span className="flip" key={at}><CardFace c={steps[at].card!} big /></span> : <span className="flip fold" key={at}>Fold</span>}<p className="say" key={`s${at}`}>{call(steps[at], seen).text}</p></>}
          </div>
          <div className="past">{steps.slice(0, Math.max(0, at)).slice(-9).map((s, i) => s.card ? <CardFace key={i} c={s.card} /> : <span key={i} className="pc foldpc">Fold</span>)}</div>
          <ol className="podium">{ORD.map((o, i) => { const r = seenPlaces.find((x) => x.place === i + 1); return <li key={o} className={r ? (r.out ? 'ko' : 'in') : ''}><span>{o}</span>{r ? <Pic m={r.m} /> : <i />}</li>; })}</ol>
          <MyBets view={view} />
        </div>}

        {phase === 'summary' && view.summary && view.result && <div className="summary">
          <ol className="podium">{view.result.order.map((m, i) => <li key={m} className={view.result!.steps.at(-1)!.runners.find((r) => r.m === m)?.out ? 'ko' : 'in'}><span>{ORD[i]}</span><Pic m={m} /></li>)}</ol>
          <ul className="sides">{view.props.map((q) => <li key={q.id}><span>{PROPS[q.id].text}</span><b>{PROPS[q.id].test(view.result!) ? 'Yes' : 'No'}</b></li>)}</ul>
          <ul className="rows scroll">{view.summary.map((r) => {
            const p = players.find((q) => q.id === r.id);
            return <li key={r.id} className={r.id === view.you ? 'me' : ''}><Face p={p} /><span className="who">{r.id === view.you ? 'YOU' : p?.name}</span>
              {r.bets.map((b, i) => <Ticket key={i} b={b.bet} state={b.won > 0 ? 'hit' : 'miss'} />)}<b className={r.total > 0 ? 'up' : r.total < 0 ? 'down' : ''}>{signed(r.total)}</b><span className="sum"><Coin />{r.coins}</span></li>;
          })}</ul>
          <Btn disabled={room.busy || me?.ready} sub={`${players.filter((p) => p.ready).length} of ${players.length} ready`} onClick={() => room.send({ type: 'ready' })}>{me?.ready ? 'Waiting' : view.race < RACES ? 'Next race' : 'Final scores'}</Btn>
        </div>}
      </section>

      {choice && mine && <Confirm view={view} choice={choice} busy={room.busy} close={() => setChoice(null)} place={(bold, double) => room.send({ type: 'bet', ...choice, bold, double })} />}
      {sheet === 'rules' && <Sheet title="How to play" close={close}><Rules /></Sheet>}
      {sheet === 'pile' && <Sheet title="The pile" close={close}>
        <p className="dim">{view.pile.length} cards everyone can see. Each player adds 1 more, then 3 are set aside unseen on every pass.</p>
        <div className="pile">{view.pile.map((c, i) => <CardFace key={i} c={c} />)}</div>
        <p className="dim">Your hand</p><div className="pile">{view.hand.map((c, i) => <CardFace key={i} c={c} />)}</div>
      </Sheet>}
      {sheet === 'menu' && <Sheet title={`Room ${view.code}`} close={close}><div className="menu">
        <Btn tone="cream" onClick={() => setSheet('rules')}>How to play</Btn>
        <Btn tone="cream" onClick={() => { setSound(!sound); setSoundState(!sound); }}>Sound {sound ? 'on' : 'off'}</Btn>
        {view.host === view.you && players.some((p) => !p.bot && p.id !== view.you) && <Btn tone="cream" onClick={() => setSheet('kick')}>Kick a player</Btn>}
        <Btn tone="red" onClick={() => { if (confirm('Leave the game? A bot takes your seat.')) void room.send({ type: 'leave' }); }}>Leave game</Btn>
      </div></Sheet>}
      {sheet === 'kick' && <Sheet title="Kick a player" close={close}><div className="menu">{players.filter((p) => !p.bot && p.id !== view.you).map((p) =>
        <Btn key={p.id} tone="red" disabled={room.busy} onClick={() => { if (confirm(`Kick ${p.name}? A bot takes their seat.`)) { void room.send({ type: 'remove', id: p.id }); close(); } }}>{p.name}</Btn>)}</div></Sheet>}
      {looking && <Sheet title={players.find((p) => p.id === looking)?.name ?? ''} close={unlook}>
        <p><Coin /> {players.find((p) => p.id === looking)?.coins} coins</p>
        <ul className="bets">{view.bets.filter((b) => b.owner === looking).map((b, i) => <BetLine key={i} b={b} />)}</ul>
        {!view.bets.some((b) => b.owner === looking) && <p className="dim">No bets yet this race</p>}
      </Sheet>}
    </div>
  );
}

const BetLine = ({ b }: { b: Bet }) => (
  <li><Ticket b={b} /><span>{'on' in b ? `${NAMES[b.on]}: ${b.pays.slice(0, 3).join(', ')}` : `${PROPS[b.prop].text}: ${b.yes ? 'yes' : 'no'}`}{b.bold && <em> Bold, -{BOLD_LOSS} if wrong</em>}</span></li>
);

const MyBets = ({ view }: { view: View }) => (
  <ul className="bets">{view.bets.filter((b) => b.owner === view.you).map((b, i) => <BetLine key={i} b={b} />)}</ul>
);

function BetBoard({ view, free, pick }: { view: View; free: boolean; pick: (c: Choice) => void }) {
  const owner = (b?: Bet) => view.players.find((p) => p.id === b?.owner);
  return <>
    <div className="cards">{MASCOTS.map((m) => {
      const t = nextTicket(view.bets, m), on = view.bets.filter((b) => 'on' in b && b.on === m);
      return (
        <button key={m} type="button" className={`card ${m}`} disabled={!free || !t} onClick={() => pick({ on: m })} aria-label={t ? `${NAMES[m]}, pays ${t.join(', ')}` : `${NAMES[m]}, sold out`}>
          <Pic m={m} /><span>{NAMES[m]}</span>
          {t ? <ol>{t.map((n, i) => <li key={i}><em>{i + 1}</em><b>{n}</b></li>)}</ol> : <b className="sold">Sold out</b>}
          <span className="taken">{on.map((b, i) => <Face key={i} p={owner(b)} />)}{Array.from({ length: TICKETS.length - ticketsGone(view.bets, m) }, (_, i) => <i key={`e${i}`} />)}</span>
        </button>
      );
    })}</div>
    <ul className="props">{view.props.map((q) => (
      <li key={q.id}><span>{PROPS[q.id].text}</span>{[true, false].map((yes) => {
        const b = propTaken(view.bets, q.id, yes);
        return <button key={String(yes)} type="button" disabled={!free || !!b} className={b ? 'gone' : yes ? 'yes' : 'no'} onClick={() => pick({ prop: q.id, yes })} aria-label={`${yes ? 'Yes' : 'No'}, pays ${yes ? q.yes : q.no}`}>{b ? <Face p={owner(b)} /> : <>{yes ? 'Yes' : 'No'}<b>{yes ? q.yes : q.no}</b></>}</button>;
      })}</li>
    ))}</ul>
  </>;
}

function Confirm({ view, choice, busy, close, place }: { view: View; choice: Choice; busy: boolean; close: () => void; place: (bold: boolean, double?: number) => void }) {
  const had = view.bets.filter((b) => b.owner === view.you);
  const doubling = view.race === RACES && had.length === betsEach(view.players.length) - 1;
  const [double, setDouble] = useState(had.length);
  const q = 'prop' in choice ? view.props.find((x) => x.id === choice.prop) : null;
  const base = 'on' in choice ? nextTicket(view.bets, choice.on) : q && [choice.yes ? q.yes : q.no];
  const title = 'on' in choice ? NAMES[choice.on] : `${PROPS[choice.prop].text}: ${choice.yes ? 'yes' : 'no'}`;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [close]);
  if (!base) return null;
  const table = (bold: boolean) => {
    const x = doubling && double === had.length ? 2 : 1;
    const pays = payouts(base, bold).map((n) => (n > 0 ? n * x : n));
    return <span className="table">{pays.map((n, i) => <span key={i} className={n < 0 ? 'bad' : ''}><em>{pays.length === 2 ? ['Right', 'Wrong'][i] : ORD[i]}</em><b>{signed(n)}</b></span>)}</span>;
  };
  return <>
    <button type="button" className="veil" aria-label="Cancel" onClick={close} />
    <div className="confirm" role="dialog" aria-modal="true" aria-label={title}>
      <div className="line"><h2>{title}</h2><button type="button" className="link" onClick={close}>Cancel</button></div>
      {doubling && <div className="dbl"><p>Last race: double the winnings on</p><div className="row">
        {had.map((b, i) => <button key={i} type="button" aria-pressed={double === i} className={double === i ? 'pickone on' : 'pickone'} onClick={() => setDouble(i)}><Ticket b={b} /></button>)}
        <button type="button" aria-pressed={double === had.length} className={double === had.length ? 'pickone on' : 'pickone'} onClick={() => setDouble(had.length)}>This one</button></div></div>}
      <button type="button" className="way safe" disabled={busy} onClick={() => place(false, doubling ? double : undefined)}><b>Safe</b>{table(false)}</button>
      <button type="button" className="way bold" disabled={busy} onClick={() => place(true, doubling ? double : undefined)}><b>Bold</b>{table(true)}</button>
    </div>
  </>;
}
