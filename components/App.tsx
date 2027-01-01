'use client';
import { useEffect, useState } from 'react';
import type { View } from '@/lib/engine';
import { ChatPop, ChatSheet, useChat } from './Chat';
import { Game } from './Game';
import { Results } from './Results';
import { ReactTray, useReactions } from './Reactions';
import { initSound } from './sound';
import { Home, Lobby } from './Start';
import { useAwake } from './useAwake';
import { useRoom } from './useRoom';

/** Everything is drawn in logical pixels (--u): a tall column, or two columns side by side where that fits better. */
function useFit() {
  useEffect(() => {
    const fit = () => {
      const root = document.documentElement, w = root.clientWidth, h = window.innerHeight;
      const tall = Math.min(w / 195, h / 380), wide = Math.min(w / 396, h / 215);
      root.classList.toggle('wide', wide > tall);
      root.style.setProperty('--u', `${Math.max(0.8, Math.min(4, Math.max(tall, wide)))}px`);
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);
}

export default function App() {
  const room = useRoom();
  const { view, error, setError } = room;
  // Someone may tap "Play again" while others are still reading the results: let them finish.
  const [finished, setFinished] = useState<View | null>(null);
  const [picking, setPicking] = useState(false);
  const chat = useChat(view);
  const corner = <div className="corner"><button type="button" className="chatbtn smile" aria-label="React" aria-expanded={picking} onClick={() => setPicking(true)}><i /></button>{chat.button}</div>;
  useFit();
  useReactions(view);
  useAwake(!!view && view.phase !== 'lobby' && view.phase !== 'over');
  useEffect(initSound, []);
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error, setError]);
  useEffect(() => {
    if (!view) setFinished(null);
    else if (view.phase === 'over') setFinished(view);
    else if (view.phase !== 'lobby') setFinished(null);
  }, [view]);

  let screen;
  if (!room.ready) screen = <p className="wait">Loading</p>;
  else if (!view) screen = <Home room={room} />;
  else if (finished) screen = <Results corner={corner} view={finished} again={() => { setFinished(null); if (view.phase === 'over') void room.send({ type: 'again' }); }} leave={() => { setFinished(null); void room.send({ type: 'leave' }); }} />;
  else if (view.phase === 'over') screen = null;
  else if (view.phase === 'lobby') screen = <Lobby corner={corner} view={view} room={room} />;
  else screen = <Game key={view.code} corner={corner} view={view} room={room} />;

  return (
    <main className="screen">
      {screen}
      {view && chat.pop && <ChatPop line={chat.pop} open={() => chat.setOpen(true)} />}
      {view && picking && <ReactTray send={room.react} close={() => setPicking(false)} />}
      {view && chat.open && <ChatSheet view={view} send={room.chat} close={() => chat.setOpen(false)} />}
      {(error || (view && room.offline)) && <div className="toast" role="alert">{error || 'Reconnecting'}</div>}
    </main>
  );
}
export type Room = ReturnType<typeof useRoom>;
