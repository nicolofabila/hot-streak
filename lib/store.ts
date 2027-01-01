import type { State } from './engine';

/**
 * Rooms live in Redis because Vercel functions keep nothing between requests.
 * Writes are compare-and-set on the version, so two phones acting at once can never overwrite each other.
 */
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 60 * 60 * 6;
const key = (code: string) => `room:${code}`;

export class StoreError extends Error {}

const SAVE = `
if (redis.call('HGET', KEYS[1], 'v') or '0') ~= ARGV[1] then return 0 end
redis.call('HSET', KEYS[1], 'v', ARGV[2], 's', ARGV[3])
redis.call('EXPIRE', KEYS[1], ARGV[4])
return 1`;

async function redis(...cmd: (string | number)[]): Promise<unknown> {
  const res = await fetch(url!, {
    method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd),
  }).catch(() => null);
  const body = await res?.json().catch(() => null);
  if (!res?.ok || !body || body.error) {
    console.error('Redis request failed', res?.status, body?.error);
    throw new StoreError('Could not reach the room database');
  }
  return body.result;
}

// Local play only: one process, so memory is enough.
const memory: Map<string, string> = ((globalThis as { __rooms?: Map<string, string> }).__rooms ??= new Map());

function check() {
  if (!url && process.env.VERCEL) throw new StoreError('Multiplayer needs a Redis database: add one in Vercel, then redeploy');
}

export async function load(code: string): Promise<State | null> {
  check();
  const raw = url ? ((await redis('HGET', key(code), 's')) as string | null) : memory.get(code);
  return raw ? (JSON.parse(raw) as State) : null;
}

/** Saves as version + 1. Returns false if someone else saved first. */
export async function save(s: State): Promise<boolean> {
  check();
  const before = s.v;
  const raw = JSON.stringify({ ...s, v: before + 1 });
  if (url) {
    if ((await redis('EVAL', SAVE, 1, key(s.code), String(before), String(before + 1), raw, TTL)) !== 1) return false;
  } else {
    const cur = memory.get(s.code);
    if ((cur ? JSON.parse(cur).v : 0) !== before) return false;
    memory.set(s.code, raw);
  }
  s.v = before + 1;
  return true;
}
