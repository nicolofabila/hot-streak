'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { MASCOTS, MAX_PLAYERS, type View } from '@/lib/engine';
import type { Room } from './App';
import { Btn, Face, Rules, Sheet } from './bits';

export function Home({ room }: { room: Room }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [rules, setRules] = useState(false);
  useEffect(() => {
    try { setName(localStorage.getItem('name') ?? ''); } catch {}
    setCode((new URLSearchParams(location.search).get('room') ?? '').toUpperCase().slice(0, 4));
  }, []);
  const go = (run: () => unknown) => {
    if (!name.trim()) { room.setError('Enter a name first'); return; }
    try { localStorage.setItem('name', name.trim()); } catch {}
    history.replaceState(null, '', location.pathname);
    void run();
  };
  const join = () => (code.length === 4 ? go(() => room.join(code, name)) : room.setError('Enter the 4 character code'));
  return (
    <div className="home">
      <div className="title"><h1>Fumble <br />Cup</h1>
        <div className="parade" aria-hidden="true">{MASCOTS.map((m, i) => <i key={m} className="jog" style={{ backgroundImage: `url(/sprites/${m}.png)`, animationDelay: `${i * -0.13}s` }} />)}</div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (code) join(); else go(() => room.create(name)); }}>
        <label>Your name<input value={name} maxLength={8} autoComplete="nickname" onChange={(e) => setName(e.target.value)} /></label>
        <Btn disabled={room.busy} onClick={() => go(() => room.create(name))}>Create room</Btn>
        <label>Or join friends
          <span className="row"><input className="code" value={code} maxLength={4} placeholder="Code" autoComplete="off" autoCapitalize="characters" onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
            <Btn tone="teal" disabled={room.busy} onClick={join}>Join</Btn></span>
        </label>
        <button type="submit" hidden />
        <button type="button" className="link" onClick={() => setRules(true)}>How to play</button>
      </form>
      {rules && <Sheet title="How to play" close={() => setRules(false)}><Rules /></Sheet>}
    </div>
  );
}

export function Lobby({ view, room, corner }: { view: View; room: Room; corner: ReactNode }) {
  const host = view.host === view.you;
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${location.origin}/?room=${view.code}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Fumble Cup', text: `Join my race, room ${view.code}`, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch (e) { if ((e as Error).name !== 'AbortError') room.setError(`Share the code ${view.code}`); }
  };
  const empty = MAX_PLAYERS - view.players.length;
  return (
    <div className="lobby">
      <div className="line"><span className="dim">Room code</span>{corner}</div>
      <h1>{view.code}</h1>
      <Btn tone="teal" onClick={share}>{copied ? 'Link copied' : 'Share link'}</Btn>
      <div className="line"><span>Players</span><span className="gold">{view.players.length} of {MAX_PLAYERS}</span></div>
      <ul className="seats scroll">
        {view.players.map((p) => (
          <li key={p.id} className={p.id === view.you ? 'seat me' : 'seat'}>
            <Face p={p} /><span>{p.name}</span><em>{p.id === view.host ? 'Host' : p.bot ?? 'Ready'}</em>
            {host && p.id !== view.you && <button type="button" className="kick" aria-label={`Kick ${p.name}`} disabled={room.busy} onClick={() => { if (p.bot || confirm(`Kick ${p.name}?`)) void room.send({ type: 'remove', id: p.id }); }}>Kick</button>}
          </li>
        ))}
        {host && empty > 0 && <li className="row">
          <button type="button" className="seat open" disabled={room.busy} onClick={() => room.send({ type: 'addBot', level: 'easy' })}>+ Easy bot</button>
          <button type="button" className="seat open" disabled={room.busy} onClick={() => room.send({ type: 'addBot', level: 'hard' })}>+ Hard bot</button>
        </li>}
      </ul>
      <div className="line"><span>Turn timer</span></div>
      <div className="row">{([0, 30, 60] as const).map((t) => (
        <button key={t} type="button" className={view.timer === t ? 'pickone on' : 'pickone'} aria-pressed={view.timer === t} disabled={!host} onClick={() => room.send({ type: 'timer', value: t })}>{t ? `${t}s` : 'Off'}</button>
      ))}</div>
      {host ? <Btn disabled={room.busy || view.players.length < 2} sub={view.players.length < 2 ? 'Add a bot or a friend' : undefined} onClick={() => room.send({ type: 'start' })}>Start game</Btn>
        : <p className="wait">Waiting for the host</p>}
      <button type="button" className="link" onClick={() => room.send({ type: 'leave' })}>Leave room</button>
    </div>
  );
}
