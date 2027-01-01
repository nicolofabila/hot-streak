import { act, joinRoom, tick, viewFor, type Action, type State } from '@/lib/engine';
import { guard, newId, newToken, reply, rng } from '@/lib/server';
import { load, save } from '@/lib/store';

type Ctx = { params: Promise<{ code: string }> };
const gone = () => reply({ error: 'No room with that code' }, 404);
const stranger = () => reply({ error: 'You are no longer in this room' }, 403);

function whoIs(req: Request, s: State) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '');
  return token ? s.players.find((p) => p.token === token) : undefined;
}
const codeOf = async (ctx: Ctx) => (await ctx.params).code.toUpperCase().slice(0, 8);

/** Each phone polls this. Whoever polls first also moves bots and expired timers along. */
export const GET = (req: Request, ctx: Ctx) => guard(async () => {
  const code = await codeOf(ctx);
  let s = await load(code);
  if (!s) return gone();
  if (!whoIs(req, s)) return stranger();
  const now = Date.now();
  if (tick(s, now, rng) && !(await save(s))) s = await load(code);
  const me = s && whoIs(req, s);
  if (!s || !me) return stranger();
  if (new URL(req.url).searchParams.get('v') === String(s.v)) return reply({ same: true, now });
  return reply({ view: viewFor(s, me.id, now) });
});

export const POST = (req: Request, ctx: Ctx) => guard(async () => {
  const code = await codeOf(ctx);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return reply({ error: 'Bad request' }, 400);
  const id = newId(), token = newToken();
  for (let i = 0; i < 8; i++) {
    const s = await load(code);
    if (!s) return gone();
    const now = Date.now();
    if (body.type === 'join') {
      joinRoom(s, id, token, body.name);
      if (await save(s)) return reply({ code, token, view: viewFor(s, id, now) });
      continue;
    }
    const me = whoIs(req, s);
    if (!me) return stranger();
    act(s, me.id, body as Action, now, rng);
    if (await save(s)) return reply({ view: viewFor(s, me.id, now) });
  }
  return reply({ error: 'The room is busy, try again' }, 409);
});
