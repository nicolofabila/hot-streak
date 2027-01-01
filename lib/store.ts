import type { State } from './engine';

/**
 * Rooms live in Redis because Vercel functions keep nothing between requests.
 * Writes are compare-and-set on the version, so two phones acting at once can never overwrite each other.
 */
const { url, token } = findRedis(process.env);
const TTL = 60 * 60 * 6;
const key = (code: string) => `room:${code}`;

/** Vercel can put a prefix on these names when the database is connected, so match on how they end. */
export function findRedis(env: Record<string, string | undefined>): { url?: string; token?: string } {
  for (const [u, t] of [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['REDIS_REST_URL', 'REDIS_REST_TOKEN']]) {
    for (const name of Object.keys(env).sort((a, b) => a.length - b.length)) {
      if (!name.endsWith(u)) continue;
      const url = env[name]?.trim(), token = env[name.slice(0, -u.length) + t]?.trim();
      if (url && token) return { url, token };
    }
  }
  return {};
}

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
  if (url || !process.env.VERCEL) return;
  const other = Object.keys(process.env).some((k) => k.endsWith('REDIS_URL') || k.endsWith('KV_URL'));
  throw new StoreError(other
    ? 'This database is the wrong type: connect Upstash for Redis in Vercel, then redeploy'
    : 'No database found in this deployment: connect Upstash for Redis in Vercel, then redeploy');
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
