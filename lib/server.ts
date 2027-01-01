import { randomBytes, randomInt } from 'node:crypto';
import { GameError } from './engine';
import { StoreError } from './store';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export const newId = () => 'p' + randomBytes(5).toString('hex');
export const newToken = () => randomBytes(18).toString('base64url');
export const rng = () => randomInt(2 ** 32) / 2 ** 32;

export const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function guard(run: () => Promise<Response>): Promise<Response> {
  try { return await run(); } catch (e) {
    if (e instanceof GameError) return reply({ error: e.message }, 400);
    if (e instanceof StoreError) return reply({ error: e.message }, 503);
    console.error(e);
    return reply({ error: 'Something went wrong' }, 500);
  }
}
