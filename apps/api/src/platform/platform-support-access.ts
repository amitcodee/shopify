import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Injectable,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type PlatformSupportAccess,
  SUPPORT_ACCESS_MINUTES,
  supportAccessInputSchema,
} from '@repo/contracts';
import type { PrismaClient } from '@repo/db';
import type { z } from 'zod';
import { type AuthUser, CurrentUser, ReqMeta, type RequestMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { ENV, type Env } from '../config/env.js';
import { PLATFORM_DB } from '../database/database.module.js';
import { OutboxService } from '../outbox/outbox.service.js';
import { PlatformAdminGuard } from './platform-admin.controller.js';

/**
 * Support access ("impersonation"): a super admin gives themself time-limited ADMIN-role access
 * to one store's admin, with a stated reason. Starting and ending it are written to the platform
 * audit log and the store's own audit log, and the store owner is emailed. While it lasts, every
 * change is audited under the admin's own user id (the guard never pretends to be the owner).
 */
@Injectable()
export class SupportAccessService {
  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    @Inject(ENV) private readonly env: Env,
    private readonly outbox: OutboxService,
  ) {}

  async list(storeId: string): Promise<PlatformSupportAccess[]> {
    const rows = await this.db.platformStoreAccess.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    const now = Date.now();
    return rows.map((r) => ({
      id: r.id,
      user: r.user,
      reason: r.reason,
      createdAt: r.createdAt.toISOString(),
      expiresAt: r.expiresAt.toISOString(),
      endedAt: r.endedAt?.toISOString() ?? null,
      active: !r.endedAt && r.expiresAt.getTime() > now,
    }));
  }

  async start(
    storeId: string,
    reason: string,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<PlatformSupportAccess> {
    const store = await this.db.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        contactEmail: true,
        members: {
          where: { role: 'OWNER' },
          take: 1,
          select: { user: { select: { email: true, name: true } } },
        },
      },
    });
    if (!store) throw new NotFoundException('Store not found.');
    const owner = store.members[0]?.user;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SUPPORT_ACCESS_MINUTES * 60_000);

    const grant = await this.db.$transaction(async (tx) => {
      // One live grant per admin and store: starting again replaces the old one.
      await tx.platformStoreAccess.updateMany({
        where: { storeId, userId: actor.id, endedAt: null, expiresAt: { gt: now } },
        data: { endedAt: now },
      });
      const created = await tx.platformStoreAccess.create({
        data: { storeId, userId: actor.id, reason, expiresAt },
      });
      const data = { reason, expiresAt: expiresAt.toISOString(), accessId: created.id };
      await tx.platformAuditLog.create({
        data: {
          actorUserId: actor.id,
          action: 'store.support_access.started',
          targetType: 'store',
          targetId: storeId,
          data,
          ipAddress: meta.ipAddress,
        },
      });
      await tx.auditLog.create({
        data: {
          storeId,
          actorUserId: actor.id,
          action: 'platform.support_access.started',
          entityType: 'store',
          entityId: storeId,
          data,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });
      await this.outbox.enqueueEmail(tx, storeId, {
        to: owner?.email ?? store.contactEmail,
        subject: `Platform support opened ${store.name}`,
        text: `Hi ${owner?.name ?? 'there'},

A member of the platform support team (${actor.email}) opened the admin of ${store.name} at ${now.toUTCString()}.

Reason: ${reason}

Access ends automatically at ${expiresAt.toUTCString()} (${SUPPORT_ACCESS_MINUTES} minutes). Everything they change is recorded under their name in Settings > Audit log:
${this.env.ADMIN_PUBLIC_URL}/s/${storeId}/settings/audit-log

If you did not expect this, reply to this email or contact support.`,
      });
      return created;
    });
    return {
      id: grant.id,
      user: { id: actor.id, name: actor.name, email: actor.email },
      reason,
      createdAt: grant.createdAt.toISOString(),
      expiresAt: grant.expiresAt.toISOString(),
      endedAt: null,
      active: true,
    };
  }

  /** Ends the caller's live grant for the store (no-op when there is none). */
  async end(storeId: string, actor: AuthUser, meta: RequestMeta): Promise<void> {
    const now = new Date();
    await this.db.$transaction(async (tx) => {
      const ended = await tx.platformStoreAccess.updateMany({
        where: { storeId, userId: actor.id, endedAt: null, expiresAt: { gt: now } },
        data: { endedAt: now },
      });
      if (ended.count === 0) return;
      await tx.platformAuditLog.create({
        data: {
          actorUserId: actor.id,
          action: 'store.support_access.ended',
          targetType: 'store',
          targetId: storeId,
          ipAddress: meta.ipAddress,
        },
      });
      await tx.auditLog.create({
        data: {
          storeId,
          actorUserId: actor.id,
          action: 'platform.support_access.ended',
          entityType: 'store',
          entityId: storeId,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
      });
    });
  }
}

@ApiTags('Platform')
@ApiBearerAuth()
@UseGuards(PlatformAdminGuard)
@Controller('platform/stores/:storeId/support-access')
export class SupportAccessController {
  constructor(private readonly access: SupportAccessService) {}

  @Get()
  list(@Param('storeId', UuidParam) storeId: string) {
    return this.access.list(storeId);
  }

  /** SUPER_ADMIN only (the platform guard allows SUPPORT to read, never to write). */
  @Post()
  @ApiZodBody(supportAccessInputSchema)
  start(
    @Param('storeId', UuidParam) storeId: string,
    @Body(new ZodPipe(supportAccessInputSchema)) body: z.output<typeof supportAccessInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.access.start(storeId, body.reason, user, meta);
  }

  @Delete()
  @HttpCode(204)
  end(
    @Param('storeId', UuidParam) storeId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.access.end(storeId, user, meta);
  }
}
