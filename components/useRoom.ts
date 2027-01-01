'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Action, Emote, View } from '@/lib/engine';

type Seat = { code: string; token: string };
const KEY = 'fumble-seat';
const stored = (): Seat | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const store = (s: Seat | null) => { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch {} };

async function call(path: string, seat: Seat | null, body?: unknown) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(seat ? { Authorization: `Bearer ${seat.token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  return { ok: !!res?.ok && !!data, status: res?.status ?? 0, data };
}

export function useRoom() {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [skew, setSkew] = useState(0);
  const seat = useRef<Seat | null>(null);
  const version = useRef(-1);
  const sending = useRef(false);

  const accept = useCallback((v: View) => {
    if (v.v < version.current) return;       // a slow reply must not undo a newer one
    version.current = v.v; setSkew(v.now - Date.now()); setView(v);
  }, []);
  const drop = useCallback(() => { seat.current = null; version.current = -1; store(null); setView(null); }, []);

  const poll = useCallback(async () => {
    const s = seat.current;
    if (!s) return;
    const r = await call(`/api/rooms/${s.code}?v=${version.current}`, s);
    if (seat.current !== s) return;
    if (r.status === 404 || r.status === 403) { drop(); setError(r.status === 403 ? 'You were removed from the room' : 'That room has closed'); return; }
    setOffline(!r.ok);
    if (r.ok && r.data.view) accept(r.data.view);
  }, [accept, drop]);

  useEffect(() => {
    seat.current = stored();
    let live = true, timer: ReturnType<typeof setTimeout> | undefined, running = false;
    const loop = async () => {
      if (running) return;
      running = true;
      clearTimeout(timer);
      if (!document.hidden) await poll();
      running = false;
      if (live) { setReady(true); timer = setTimeout(loop, 1000); }
    };
    const back = () => { if (!document.hidden) void loop(); };
    void loop();
    document.addEventListener('visibilitychange', back);
    return () => { live = false; clearTimeout(timer); document.removeEventListener('visibilitychange', back); };
  }, [poll]);

  const once = useCallback(async <T,>(run: () => Promise<T>) => {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError('');
    try { return await run(); } finally { sending.current = false; setBusy(false); }
  }, []);

  const enter = useCallback((path: string, body: unknown) => once(async () => {
    const r = await call(path, null, body);
    if (!r.ok) { setError(r.data?.error ?? 'No connection, try again'); return; }
    seat.current = { code: r.data.code, token: r.data.token };
    store(seat.current); version.current = -1; accept(r.data.view);
  }), [accept, once]);

  const send = useCallback((a: Action) => once(async () => {
    const s = seat.current;
    if (!s) return;
    const r = await call(`/api/rooms/${s.code}`, s, a);
    if (a.type === 'leave' && r.ok) { drop(); return; }
    if (r.ok) accept(r.data.view); else { setError(r.data?.error ?? 'No connection, try again'); void poll(); }
  }), [accept, drop, once, poll]);

  /** Chat never waits for, or blocks, a move in progress. */
  const chat = useCallback(async (text: string) => {
    const s = seat.current;
    if (!s) return false;
    const r = await call(`/api/rooms/${s.code}`, s, { type: 'chat', text });
    if (seat.current !== s) return false;
    if (r.ok) accept(r.data.view); else setError(r.data?.error ?? 'No connection, try again');
    return r.ok;
  }, [accept]);

  /** A reaction is a passing thing: if it does not arrive, say nothing. */
  const react = useCallback(async (emote: Emote) => {
    const s = seat.current;
    if (!s) return;
    const r = await call(`/api/rooms/${s.code}`, s, { type: 'react', emote });
    if (seat.current === s && r.ok) accept(r.data.view);
  }, [accept]);

  return {
    react, chat, view, error, setError, offline, busy, ready, skew, send,
    create: (name: string) => enter('/api/rooms', { name }),
    join: (code: string, name: string) => enter(`/api/rooms/${encodeURIComponent(code)}`, { type: 'join', name }),
  };
}
