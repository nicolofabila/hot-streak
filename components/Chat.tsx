'use client';
import { useEffect, useRef, useState } from 'react';
import { CHAT_MAX, type View } from '@/lib/engine';
import { Btn, Face } from './bits';
import { play } from './sound';

/** Unread count and the message to pop up, for whichever screen is showing. */
export function useChat(view: View | null) {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState<number | null>(null);
  const [pop, setPop] = useState<View['chat'][number] | null>(null);
  const heard = useRef<number | null>(null);
  const lines = view?.chat ?? [];
  const last = lines[lines.length - 1];
  const lastId = last?.id ?? 0, code = view?.code;

  useEffect(() => { heard.current = null; setRead(null); setOpen(false); setPop(null); }, [code]);
  useEffect(() => {
    if (!code) return;
    if (heard.current === null) { heard.current = lastId; setRead(lastId); return; } // old messages are not news
    if (lastId <= heard.current) return;
    heard.current = lastId;
    if (last.who === view?.you) return;
    play('chat');
    if (!open) setPop(last);
  }, [code, lastId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setRead(lastId); setPop(null); } }, [open, lastId]);
  useEffect(() => { if (!pop) return; const t = setTimeout(() => setPop(null), 5000); return () => clearTimeout(t); }, [pop]);

  const unread = read === null ? 0 : lines.filter((c) => c.id > read && c.who !== view?.you).length;
  const button = <button type="button" className="chatbtn" aria-label={unread ? `Chat, ${unread} new` : 'Chat'} onClick={() => setOpen(true)}><i /><i /><i />{unread > 0 && <b>{Math.min(unread, 9)}</b>}</button>;
  return { open, setOpen, pop, button };
}

export function ChatPop({ line, open }: { line: View['chat'][number]; open: () => void }) {
  return <button type="button" className="pop" key={line.id} onClick={open} aria-live="polite"><Face p={line} /><span><em>{line.name}</em> {line.text}</span></button>;
}

type Send = (text: string) => Promise<boolean>;

/** The messages and the box to type in. */
export function ChatBox({ view, send, fitted }: { view: View; send: Send; fitted?: unknown }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const lastId = view.chat[view.chat.length - 1]?.id;
  useEffect(() => { list.current?.scrollTo(0, list.current.scrollHeight); }, [lastId, fitted]);
  const submit = async () => {
    if (busy || !text.trim()) return;
    setBusy(true);
    if (await send(text)) setText('');
    setBusy(false);
  };
  return <>
    <ul className="scroll" ref={list}>
      {!view.chat.length && <li className="lilac">No messages yet. Say hello!</li>}
      {view.chat.map((c) => (
        <li key={c.id} className={c.who === view.you ? 'said mine' : 'said'}><Face p={c} /><div><em>{c.who === view.you ? 'You' : c.name}</em><p>{c.text}</p></div></li>
      ))}
    </ul>
    <form className="row" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <input aria-label="Message" placeholder="Message" value={text} maxLength={CHAT_MAX} autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') e.currentTarget.blur(); }} />
      <Btn type="submit" disabled={busy || !text.trim()}>Send</Btn>
    </form>
  </>;
}

export function ChatSheet({ view, send, close }: { view: View; send: Send; close: () => void }) {
  const [room, setRoom] = useState<{ height: number; top: number } | null>(null);
  // Keep the box you type in above the phone's keyboard.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => setRoom({ height: vv.height, top: vv.offsetTop });
    fit();
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); };
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [close]);
  return (
    <div className="sheet chat" role="dialog" aria-modal="true" aria-label="Chat" style={room ? { height: room.height, top: room.top, bottom: 'auto' } : undefined}>
      <div className="line"><h2>Chat</h2><button type="button" className="link light" onClick={close}>Close</button></div>
      <ChatBox view={view} send={send} fitted={room} />
    </div>
  );
}
