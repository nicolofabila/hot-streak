import { describe, expect, it } from 'vitest';
import { findRedis } from '../lib/store';

describe('finding the database', () => {
  const want = { url: 'https://x', token: 't' };
  it('accepts the usual names, with or without a prefix', () => {
    expect(findRedis({ KV_REST_API_URL: 'https://x', KV_REST_API_TOKEN: 't' })).toEqual(want);
    expect(findRedis({ UPSTASH_REDIS_REST_URL: 'https://x', UPSTASH_REDIS_REST_TOKEN: 't' })).toEqual(want);
    expect(findRedis({ STORAGE_KV_REST_API_URL: 'https://x', STORAGE_KV_REST_API_TOKEN: 't', STORAGE_KV_REST_API_READ_ONLY_TOKEN: 'ro' })).toEqual(want);
  });
  it('needs an address and its own token', () => {
    expect(findRedis({ A_KV_REST_API_URL: 'https://x', B_KV_REST_API_TOKEN: 't' })).toEqual({});
    expect(findRedis({ REDIS_URL: 'redis://x' })).toEqual({});
  });
});
