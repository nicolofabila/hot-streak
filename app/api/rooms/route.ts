import { createRoom, GameError, viewFor } from '@/lib/engine';
import { guard, newCode, newId, newToken, reply } from '@/lib/server';
import { save } from '@/lib/store';

export const POST = (req: Request) => guard(async () => {
  const body = await req.json().catch(() => ({}));
  const id = newId(), token = newToken(), now = Date.now();
  for (let i = 0; i < 6; i++) {
    const s = createRoom(newCode(), id, token, body?.name, now);
    if (await save(s)) return reply({ code: s.code, token, view: viewFor(s, id, now) });
  }
  throw new GameError('Could not open a room, try again');
});
