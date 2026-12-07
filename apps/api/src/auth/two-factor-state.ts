import type { User } from '@repo/db';

/** 2FA as staff see it: an authenticator app wins if both were ever set. */
export function twoFactorState(user: Pick<User, 'totpEnabledAt' | 'mfaEmailEnabledAt'>): {
  twoFactorEnabled: boolean;
  twoFactorMethod: 'totp' | 'email' | null;
} {
  const method = user.totpEnabledAt ? 'totp' : user.mfaEmailEnabledAt ? 'email' : null;
  return { twoFactorEnabled: method !== null, twoFactorMethod: method };
}
