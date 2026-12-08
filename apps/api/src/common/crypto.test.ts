import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret } from './crypto.js';

const KEY = 'test-key-for-crypto-unit-tests-0000000000';

describe('encryptSecret / decryptSecret', () => {
  it('round-trips and supports key rotation', () => {
    const payload = encryptSecret(KEY, 'top secret');
    expect(decryptSecret(KEY, payload)).toBe('top secret');
    expect(decryptSecret(['old-key-that-does-not-match-0000000000', KEY], payload)).toBe(
      'top secret',
    );
  });

  it('rejects a tampered ciphertext', () => {
    const [iv, tag, data] = encryptSecret(KEY, 'top secret').split('.');
    const flipped = Buffer.from(data!, 'base64url');
    flipped[0] = flipped[0]! ^ 1;
    expect(() => decryptSecret(KEY, [iv, tag, flipped.toString('base64url')].join('.'))).toThrow();
  });

  // Semgrep gcm-no-tag-length: without a fixed tag length, a 4-byte tag would be accepted, so a
  // forged value only needs to match 32 bits of the tag instead of 128.
  it('rejects a shortened authentication tag', () => {
    const [iv, tag, data] = encryptSecret(KEY, 'top secret').split('.');
    const short = Buffer.from(tag!, 'base64url').subarray(0, 4).toString('base64url');
    expect(() => decryptSecret(KEY, [iv, short, data].join('.'))).toThrow();
  });
});
