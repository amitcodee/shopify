import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  AuthSession,
  LoginInput,
  LoginResult,
  SignupInput,
  TwoFactorSetup,
} from '@repo/contracts';
import type { PrismaClient, TenantTx, User } from '@repo/db';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { decryptSecret, encryptSecret, signToken, verifyToken } from '../common/crypto.js';
import type { AuthUser, RequestMeta } from '../common/request.js';
import { ENV, type Env, decryptionKeys } from '../config/env.js';
import { APP_DB } from '../database/database.module.js';
import { platformEmail } from '../email/platform-email.js';
import { OutboxService } from '../outbox/outbox.service.js';
import { PlatformSettingsService } from '../platform/platform-settings.service.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './session.service.js';
import { generateTotpSecret, otpauthUrl, verifyTotp } from './totp.js';
import { twoFactorState } from './two-factor-state.js';

const INVALID_CREDENTIALS = 'Invalid email or password.';
const INVALID_CODE = 'That code is not valid. Check your authenticator app and try again.';
const LOCKED =
  'Too many failed sign-in attempts. We emailed you a link to unlock your account, or try again in 15 minutes.';
const MFA_TTL_MS = 5 * 60 * 1000;
/** Failed password/code attempts before the account is locked for LOCK_MS. */
const MAX_FAILED_LOGINS = 10;
const LOCK_MS = 15 * 60 * 1000;
const VERIFY_EMAIL_TTL_MS = 24 * 60 * 60 * 1000;
/** The emailed 6-digit code: short-lived, and void after a few wrong guesses. */
const EMAIL_CODE_TTL_MS = 30 * 60 * 1000;
const EMAIL_CODE_MAX_TRIES = 5;
const WRONG_EMAIL_CODE = 'That code is not right. Check the email and try again.';
const EXPIRED_EMAIL_CODE = 'This code has expired. Send a new one and use the latest email.';
const INVALID_VERIFY_LINK = 'This verification link is invalid or has expired.';
const INVALID_RESET_LINK = 'This password reset link is invalid or has expired.';
const INVALID_UNLOCK_LINK = 'This unlock link is invalid or has expired.';
const RESET_TTL_MS = 60 * 60 * 1000;
/** Emailed sign-in codes (email 2FA): 10 minutes, void after a few wrong guesses. */
const MFA_EMAIL_TTL_MS = 10 * 60 * 1000;
const MFA_EMAIL_MAX_TRIES = 5;
const WRONG_MFA_EMAIL_CODE = 'That code is not right. Use the latest code we emailed you.';
const EXPIRED_MFA_EMAIL_CODE = 'This code has expired. Send a new one.';

@Injectable()
export class AuthService {
  constructor(
    @Inject(APP_DB) private readonly db: PrismaClient,
    @Inject(ENV) private readonly env: Env,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
    private readonly platformSettings: PlatformSettingsService,
    private readonly outbox: OutboxService,
  ) {}

  async signup(input: SignupInput, meta: RequestMeta): Promise<AuthSession> {
    if (!(await this.platformSettings.get()).signupsEnabled) {
      throw new ForbiddenException('Sign-ups are currently closed.');
    }
    const existing = await this.db.user.findUnique({ where: { email: input.email } });
    if (existing) throw new ConflictException('An account with this email already exists.');

    const passwordHash = await this.passwords.hash(input.password);
    const user = await this.db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { email: input.email, name: input.name, passwordHash },
      });
      await this.sendVerificationEmail(tx, created);
      return created;
    });
    return this.issueSession(user, meta);
  }

  /** Opening the emailed link proves control of the address. Idempotent while the link is valid. */
  async verifyEmail(token: string): Promise<void> {
    const claim = verifyToken<{ uid: string; email: string }>(
      this.env.APP_ENCRYPTION_KEY,
      'verify-email',
      token,
    );
    const user = claim ? await this.db.user.findUnique({ where: { id: claim.uid } }) : null;
    // The email in the link must still be the account's email.
    if (!user || user.email !== claim?.email || user.disabledAt) {
      throw new BadRequestException(INVALID_VERIFY_LINK);
    }
    await this.db.user.updateMany({
      where: { id: user.id, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date(), emailCodeHash: null, emailCodeExpires: null },
    });
  }

  /** The 6-digit code from the same email, typed by the signed-in user. */
  async verifyEmailCode(actor: AuthUser, code: string): Promise<void> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (user.emailVerifiedAt) return;
    if (
      !user.emailCodeHash ||
      !user.emailCodeExpires ||
      user.emailCodeExpires < new Date() ||
      user.emailCodeTries >= EMAIL_CODE_MAX_TRIES
    ) {
      throw new BadRequestException(EXPIRED_EMAIL_CODE);
    }
    const given = Buffer.from(hashEmailCode(user.id, code));
    const expected = Buffer.from(user.emailCodeHash);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      // Conditional, so parallel guesses cannot go past the limit.
      await this.db.user.updateMany({
        where: { id: user.id, emailCodeTries: { lt: EMAIL_CODE_MAX_TRIES } },
        data: { emailCodeTries: { increment: 1 } },
      });
      throw new BadRequestException(WRONG_EMAIL_CODE);
    }
    await this.db.user.updateMany({
      where: { id: user.id, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date(), emailCodeHash: null, emailCodeExpires: null },
    });
  }

  /** Emails a password reset link. Same response whether or not the account exists. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.db.user.findUnique({ where: { email } });
    if (!user || user.disabledAt) return;
    const url = `${this.env.ADMIN_PUBLIC_URL}/reset-password/${this.resetToken(user)}`;
    await this.db.$transaction((tx) =>
      this.outbox.enqueueEmail(
        tx,
        null,
        platformEmail(
          {
            to: user.email,
            subject: 'Reset your MakeeShop password',
            preheader: 'Choose a new password for your MakeeShop account.',
            heading: 'Reset your password',
            intro: [
              `Hi ${user.name},`,
              'Someone asked to reset the password for your MakeeShop account. If it was you, choose a new password:',
            ],
            button: { label: 'Choose a new password', url },
            outro: ['This link expires in 1 hour and works once.'],
            footnote:
              'If you did not ask for this, ignore this email: your password stays the same.',
          },
          this.siteUrl(),
        ),
      ),
    );
  }

  /**
   * Sets a new password from an emailed link. The link is bound to the current password hash, so
   * it works once. Clears any lockout and signs the user out everywhere; it does not sign them
   * in, so two-factor authentication still applies at the next sign-in.
   */
  async resetPassword(token: string, password: string): Promise<void> {
    const claim = verifyToken<{ uid: string; ph: string }>(
      this.env.APP_ENCRYPTION_KEY,
      'reset-password',
      token,
    );
    const user = claim ? await this.db.user.findUnique({ where: { id: claim.uid } }) : null;
    if (!user || user.disabledAt || claim?.ph !== passwordFingerprint(user.passwordHash)) {
      throw new BadRequestException(INVALID_RESET_LINK);
    }
    const passwordHash = await this.passwords.hash(password);
    const updated = await this.db.user.updateMany({
      // Conditional on the old hash: two concurrent uses of one link cannot both succeed.
      where: { id: user.id, passwordHash: user.passwordHash },
      data: { passwordHash, failedLoginCount: 0, lockedUntil: null },
    });
    if (updated.count === 0) throw new BadRequestException(INVALID_RESET_LINK);
    await this.sessions.revokeAllForUser(user.id);
  }

  /** Ends a lockout early from the link emailed when it started (proves inbox control). */
  async unlockAccount(token: string): Promise<void> {
    const claim = verifyToken<{ uid: string; lu: number }>(
      this.env.APP_ENCRYPTION_KEY,
      'unlock-account',
      token,
    );
    const user = claim ? await this.db.user.findUnique({ where: { id: claim.uid } }) : null;
    // Bound to this lockout: the link stops working once used or once the lock is replaced.
    if (!user || user.disabledAt || user.lockedUntil?.getTime() !== claim?.lu) {
      throw new BadRequestException(INVALID_UNLOCK_LINK);
    }
    await this.db.user.updateMany({
      where: { id: user.id, lockedUntil: user.lockedUntil },
      data: { lockedUntil: null, failedLoginCount: 0 },
    });
  }

  /** Sends a fresh link to a signed-in user who has not verified yet; no-op once verified. */
  async resendVerification(actor: AuthUser): Promise<void> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (user.emailVerifiedAt) return;
    await this.db.$transaction((tx) => this.sendVerificationEmail(tx, user));
  }

  /** Password step. With 2FA enabled it returns a 5-minute signed challenge instead of a session. */
  async login(input: LoginInput, meta: RequestMeta): Promise<LoginResult> {
    const user = await this.db.user.findUnique({ where: { email: input.email } });
    const valid = user
      ? await this.passwords.verify(user.passwordHash, input.password)
      : await this.passwords.verifyAgainstDummy(input.password);
    if (user && isLocked(user)) throw new UnauthorizedException(LOCKED);
    if (user && !valid) await this.recordFailure(user.id);
    if (!user || !valid || user.disabledAt) throw new UnauthorizedException(INVALID_CREDENTIALS);
    if (user.totpEnabledAt || user.mfaEmailEnabledAt) {
      const mfaToken = signToken(
        this.env.APP_ENCRYPTION_KEY,
        'mfa-login',
        { uid: user.id },
        MFA_TTL_MS,
      );
      if (user.totpEnabledAt) return { mfaRequired: true, mfaToken, mfaMethod: 'totp' };
      await this.sendMfaEmailCode(user, 'sign-in');
      return { mfaRequired: true, mfaToken, mfaMethod: 'email', sentTo: maskEmail(user.email) };
    }
    return this.issueSession(user, meta);
  }

  /** Second step: the challenge plus a current TOTP code yields a session. */
  async completeMfaLogin(mfaToken: string, code: string, meta: RequestMeta): Promise<AuthSession> {
    const challenge = verifyToken<{ uid: string }>(
      this.env.APP_ENCRYPTION_KEY,
      'mfa-login',
      mfaToken,
    );
    const user = challenge ? await this.db.user.findUnique({ where: { id: challenge.uid } }) : null;
    if (!user || user.disabledAt || (!user.totpEnabledAt && !user.mfaEmailEnabledAt)) {
      throw new UnauthorizedException('Your sign-in expired. Please start again.');
    }
    if (isLocked(user)) throw new UnauthorizedException(LOCKED);
    try {
      if (user.totpEnabledAt) await this.consumeCode(user, code);
      else await this.consumeMfaEmailCode(user, code);
    } catch (error) {
      await this.recordFailure(user.id);
      throw error;
    }
    return this.issueSession(user, meta);
  }

  /** Emails a fresh sign-in code for an email-2FA challenge (the old code stops working). */
  async resendMfaEmail(mfaToken: string): Promise<{ sentTo: string }> {
    const challenge = verifyToken<{ uid: string }>(
      this.env.APP_ENCRYPTION_KEY,
      'mfa-login',
      mfaToken,
    );
    const user = challenge ? await this.db.user.findUnique({ where: { id: challenge.uid } }) : null;
    if (!user || user.disabledAt || user.totpEnabledAt || !user.mfaEmailEnabledAt) {
      throw new UnauthorizedException('Your sign-in expired. Please start again.');
    }
    if (isLocked(user)) throw new UnauthorizedException(LOCKED);
    await this.sendMfaEmailCode(user, 'sign-in');
    return { sentTo: maskEmail(user.email) };
  }

  /**
   * Email 2FA: emails a code to confirm turning it on (when 2FA is off) or off (when email 2FA
   * is on). Not offered while an authenticator app is on.
   */
  async sendTwoFactorEmailCode(actor: AuthUser): Promise<{ sentTo: string }> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (user.totpEnabledAt) {
      throw new ConflictException('Your authenticator app is on. Turn it off to use email codes.');
    }
    await this.sendMfaEmailCode(user, user.mfaEmailEnabledAt ? 'turn-off' : 'turn-on');
    return { sentTo: maskEmail(user.email) };
  }

  async enableEmailTwoFactor(actor: AuthUser, code: string, keepSessionId: string): Promise<void> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (user.totpEnabledAt || user.mfaEmailEnabledAt) {
      throw new ConflictException('Two-factor authentication is already on.');
    }
    await this.consumeMfaEmailCode(user, code);
    await this.db.user.update({ where: { id: user.id }, data: { mfaEmailEnabledAt: new Date() } });
    await this.sessions.revokeOthers(user.id, keepSessionId);
  }

  logout(token: string): Promise<void> {
    return this.sessions.revoke(token);
  }

  /** Starts enrollment: stores a new encrypted secret (inactive until confirmed). */
  async startTwoFactorSetup(actor: AuthUser): Promise<TwoFactorSetup> {
    if (actor.twoFactorEnabled)
      throw new ConflictException('Two-factor authentication is already on.');
    const secret = generateTotpSecret();
    await this.db.user.update({
      where: { id: actor.id },
      data: {
        totpSecretEnc: encryptSecret(this.env.APP_ENCRYPTION_KEY, secret),
        totpLastStep: null,
      },
    });
    return { secret, otpauthUrl: otpauthUrl(secret, actor.email, 'MakeeShop') };
  }

  /** Turning 2FA on or off signs out every other session (keepSessionId stays signed in). */
  async enableTwoFactor(actor: AuthUser, code: string, keepSessionId: string): Promise<void> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (user.totpEnabledAt) throw new ConflictException('Two-factor authentication is already on.');
    if (!user.totpSecretEnc) throw new BadRequestException('Start two-factor setup first.');
    await this.consumeCode(user, code);
    await this.db.user.update({ where: { id: user.id }, data: { totpEnabledAt: new Date() } });
    await this.sessions.revokeOthers(user.id, keepSessionId);
  }

  /** Turns off whichever method is on; the code comes from the app or from the latest email. */
  async disableTwoFactor(actor: AuthUser, code: string, keepSessionId: string): Promise<void> {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: actor.id } });
    if (user.totpEnabledAt) {
      await this.consumeCode(user, code);
      await this.db.user.update({
        where: { id: user.id },
        data: { totpEnabledAt: null, totpSecretEnc: null, totpLastStep: null },
      });
    } else if (user.mfaEmailEnabledAt) {
      await this.consumeMfaEmailCode(user, code);
      await this.db.user.update({ where: { id: user.id }, data: { mfaEmailEnabledAt: null } });
    } else {
      throw new BadRequestException('Two-factor authentication is not on.');
    }
    await this.sessions.revokeOthers(user.id, keepSessionId);
  }

  /**
   * Counts a failed attempt atomically; the 10th failure locks the account for 15 minutes and
   * emails the owner a link to unlock it (or to reset the password if it was not them).
   */
  private async recordFailure(userId: string): Promise<void> {
    const [row] = await this.db.$queryRaw<{ lockedUntil: Date | null; locked: boolean }[]>`
      UPDATE "User" SET
        "lockedUntil" = CASE WHEN "failedLoginCount" + 1 >= ${MAX_FAILED_LOGINS}::int
                             THEN now() + make_interval(secs => ${LOCK_MS / 1000}::double precision)
                             ELSE "lockedUntil" END,
        "failedLoginCount" = CASE WHEN "failedLoginCount" + 1 >= ${MAX_FAILED_LOGINS}::int
                                  THEN 0 ELSE "failedLoginCount" + 1 END
      WHERE id = ${userId}::uuid
      RETURNING "lockedUntil", ("failedLoginCount" = 0 AND "lockedUntil" > now()) AS locked`;
    if (!row?.locked || !row.lockedUntil) return;
    const user = await this.db.user.findUniqueOrThrow({ where: { id: userId } });
    const unlock = signToken(
      this.env.APP_ENCRYPTION_KEY,
      'unlock-account',
      { uid: user.id, lu: row.lockedUntil.getTime() },
      LOCK_MS,
    );
    const admin = this.env.ADMIN_PUBLIC_URL;
    await this.db.$transaction((tx) =>
      this.outbox.enqueueEmail(tx, null, {
        to: user.email,
        subject: 'Your account was locked',
        text: `Hi ${user.name},\n\nWe locked your account for 15 minutes after ${MAX_FAILED_LOGINS} failed sign-in attempts.\n\nIf this was you, unlock it now:\n${admin}/unlock/${unlock}\n\nIf it was not you, someone may be trying to guess your password. Choose a new one:\n${admin}/reset-password/${this.resetToken(user)}`,
      }),
    );
  }

  private resetToken(user: User): string {
    return signToken(
      this.env.APP_ENCRYPTION_KEY,
      'reset-password',
      { uid: user.id, ph: passwordFingerprint(user.passwordHash) },
      RESET_TTL_MS,
    );
  }

  /** Verifies a TOTP code and records its time step so it cannot be replayed. */
  private async consumeCode(user: User, code: string): Promise<void> {
    if (!user.totpSecretEnc) throw new UnauthorizedException(INVALID_CODE);
    const secret = decryptSecret(decryptionKeys(this.env), user.totpSecretEnc);
    const step = verifyTotp(secret, code);
    if (step === null || (user.totpLastStep !== null && step <= user.totpLastStep)) {
      throw new UnauthorizedException(INVALID_CODE);
    }
    // Conditional update closes the race between two concurrent uses of the same code.
    const claimed = await this.db.user.updateMany({
      where: { id: user.id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
      data: { totpLastStep: step },
    });
    if (claimed.count === 0) throw new UnauthorizedException(INVALID_CODE);
  }

  /** Stores a new 6-digit code (replacing any earlier one) and emails it. */
  private async sendMfaEmailCode(
    user: User,
    purpose: 'sign-in' | 'turn-on' | 'turn-off',
  ): Promise<void> {
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const what = {
      'sign-in': 'sign in to MakeeShop',
      'turn-on': 'turn on email two-factor authentication',
      'turn-off': 'turn off two-factor authentication',
    }[purpose];
    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          mfaEmailCodeHash: hashMfaEmailCode(user.id, code),
          mfaEmailCodeExpires: new Date(Date.now() + MFA_EMAIL_TTL_MS),
          mfaEmailCodeTries: 0,
        },
      });
      await this.outbox.enqueueEmail(tx, null, {
        to: user.email,
        subject: `${code} is your MakeeShop security code`,
        text: `Hi ${user.name},\n\nYour code to ${what} is:\n\n${code}\n\nIt expires in 10 minutes. If you did not ask for it, change your password: someone may know it.`,
      });
    });
  }

  /** Checks an emailed code once: a match clears it, a miss counts toward the limit. */
  private async consumeMfaEmailCode(user: User, code: string): Promise<void> {
    if (
      !user.mfaEmailCodeHash ||
      !user.mfaEmailCodeExpires ||
      user.mfaEmailCodeExpires < new Date() ||
      user.mfaEmailCodeTries >= MFA_EMAIL_MAX_TRIES
    ) {
      throw new UnauthorizedException(EXPIRED_MFA_EMAIL_CODE);
    }
    const expected = Buffer.from(user.mfaEmailCodeHash);
    const given = Buffer.from(hashMfaEmailCode(user.id, code));
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      await this.db.user.updateMany({
        where: { id: user.id, mfaEmailCodeTries: { lt: MFA_EMAIL_MAX_TRIES } },
        data: { mfaEmailCodeTries: { increment: 1 } },
      });
      throw new UnauthorizedException(WRONG_MFA_EMAIL_CODE);
    }
    // Conditional clear: two concurrent uses of one code cannot both succeed.
    const claimed = await this.db.user.updateMany({
      where: { id: user.id, mfaEmailCodeHash: user.mfaEmailCodeHash },
      data: { mfaEmailCodeHash: null, mfaEmailCodeExpires: null, mfaEmailCodeTries: 0 },
    });
    if (claimed.count === 0) throw new UnauthorizedException(EXPIRED_MFA_EMAIL_CODE);
  }

  /** Enqueued in the caller's transaction: the email exists iff the account does. */
  private async sendVerificationEmail(tx: TenantTx, user: User): Promise<void> {
    const token = signToken(
      this.env.APP_ENCRYPTION_KEY,
      'verify-email',
      { uid: user.id, email: user.email },
      VERIFY_EMAIL_TTL_MS,
    );
    const url = `${this.env.ADMIN_PUBLIC_URL}/verify-email/${token}`;
    // A new email replaces the previous code; each link stays valid for its own 24 hours.
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await tx.user.update({
      where: { id: user.id },
      data: {
        emailCodeHash: hashEmailCode(user.id, code),
        emailCodeExpires: new Date(Date.now() + EMAIL_CODE_TTL_MS),
        emailCodeTries: 0,
      },
    });
    await this.outbox.enqueueEmail(
      tx,
      null,
      platformEmail(
        {
          to: user.email,
          subject: `${code} is your MakeeShop confirmation code`,
          preheader: 'Confirm your email to finish setting up your MakeeShop account.',
          heading: 'Confirm your email address',
          intro: [
            `Hi ${user.name},`,
            'Welcome to MakeeShop. Enter this code on the confirmation screen to finish setting up your account:',
          ],
          code,
          buttonLead: 'The code expires in 30 minutes. Or confirm with one click:',
          button: { label: 'Confirm email address', url },
          footnote:
            'You got this email because someone signed up for MakeeShop with this address. If it was not you, ignore it and nothing will be activated. Never share this code with anyone.',
        },
        this.siteUrl(),
      ),
    );
  }

  /** The marketing site, for the logo link in account emails. */
  private siteUrl(): string {
    return this.env.STOREFRONT_PUBLIC_URL.replace('{subdomain}.', '');
  }

  private async issueSession(user: User, meta: RequestMeta): Promise<AuthSession> {
    if (user.failedLoginCount > 0 || user.lockedUntil) {
      await this.db.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockedUntil: null },
      });
    }
    const { token, expiresAt } = await this.sessions.create(user.id, meta);
    return {
      token,
      expiresAt: expiresAt.toISOString(),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        platformRole: user.platformRole,
        ...twoFactorState(user),
        emailVerified: user.emailVerifiedAt !== null,
      },
    };
  }
}

function isLocked(user: User): boolean {
  return user.lockedUntil !== null && user.lockedUntil > new Date();
}

/** Short digest of the password hash: changes whenever the password does (single-use links). */
function passwordFingerprint(passwordHash: string): string {
  return createHash('sha256').update(passwordHash).digest('base64url').slice(0, 22);
}

/** Per-user salted, so equal codes for two accounts never share a hash. */
function hashMfaEmailCode(userId: string, code: string): string {
  return createHash('sha256').update(`mfa:${userId}:${code}`).digest('base64url');
}

/** a***@gmail.com: enough to recognise the inbox, not to reveal it to someone at the keyboard. */
function maskEmail(email: string): string {
  const [name = '', domain = ''] = email.split('@');
  return `${name.slice(0, 1)}${'*'.repeat(Math.max(1, Math.min(name.length - 1, 6)))}@${domain}`;
}

function hashEmailCode(userId: string, code: string): string {
  return createHash('sha256').update(`${userId}:${code}`).digest('base64url');
}
