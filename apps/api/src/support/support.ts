import { randomUUID } from 'node:crypto';
import { basename } from 'node:path';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  createSupportTicketSchema,
  SUPPORT_CATEGORIES,
  SUPPORT_FILE_TYPES,
  SUPPORT_MAX_FILE_BYTES,
  SUPPORT_MAX_FILES,
  type SupportCategory,
  type SupportStaff,
  type SupportStatus,
  type SupportTicket,
  type SupportTicketPage,
  supportReplySchema,
  supportTicketQuerySchema,
  updateSupportTicketSchema,
} from '@repo/contracts';
import type { Prisma, PrismaClient } from '@repo/db';
import type { Response } from 'express';
import type { z } from 'zod';
import {
  type AuthUser,
  CurrentStore,
  CurrentUser,
  ReqMeta,
  type RequestMeta,
  type StoreContext,
} from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ZodPipe } from '../common/zod.js';
import { ENV, type Env } from '../config/env.js';
import { PLATFORM_DB } from '../database/database.module.js';
import { OutboxService } from '../outbox/outbox.service.js';
import {
  AllowSupportStaffWrites,
  PlatformAdminGuard,
} from '../platform/platform-admin.controller.js';
import { PlatformSettingsService } from '../platform/platform-settings.service.js';
import { OBJECT_STORAGE, type ObjectStorage } from '../storage/storage.js';
import {
  AllowBillingLocked,
  AllowClosedStore,
  AllowSuspendedStore,
  StoreAccessGuard,
} from '../tenancy/store-access.guard.js';

type FileType = (typeof SUPPORT_FILE_TYPES)[number];

/** The real type of an upload, from its first bytes (the browser's claim is not trusted). */
export function sniffSupportFile(data: Buffer, filename: string): FileType | null {
  const head = data.subarray(0, 12);
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return 'image/png';
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg';
  if (head.subarray(0, 4).toString('latin1') === 'GIF8') return 'image/gif';
  if (
    head.subarray(0, 4).toString('latin1') === 'RIFF' &&
    head.subarray(8, 12).toString('latin1') === 'WEBP'
  )
    return 'image/webp';
  if (head.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  const ext = filename.toLowerCase().split('.').pop();
  if (ext === 'txt' || ext === 'csv' || ext === 'log') {
    const sample = data.subarray(0, 64 * 1024);
    if (sample.includes(0)) return null;
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(sample);
    } catch {
      return null;
    }
    return ext === 'csv' ? 'text/csv' : 'text/plain';
  }
  return null;
}

function cleanFilename(name: string): string {
  const base = basename(name.replaceAll('\\', '/'))
    // eslint-disable-next-line no-control-regex -- control characters are what is removed.
    .replace(/[\u0000-\u001f\u007f"<>]/g, '')
    .trim();
  return (base || 'attachment').slice(0, 120);
}

const PERSON = { select: { id: true, name: true, email: true } } as const;

/** Where a ticket list or ticket is seen from: the merchant's store, or platform staff. */
type Viewer = { kind: 'store'; storeId: string } | { kind: 'staff'; userId: string };

@Injectable()
export class SupportService {
  constructor(
    @Inject(PLATFORM_DB) private readonly db: PrismaClient,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
    @Inject(ENV) private readonly env: Env,
    private readonly outbox: OutboxService,
    private readonly settings: PlatformSettingsService,
  ) {}

  async list(
    viewer: Viewer,
    query: z.output<typeof supportTicketQuerySchema>,
  ): Promise<SupportTicketPage> {
    const staff = viewer.kind === 'staff';
    const scope: Prisma.SupportTicketWhereInput = {
      ...(viewer.kind === 'store' ? { storeId: viewer.storeId } : {}),
      ...(staff && query.storeId ? { storeId: query.storeId } : {}),
      ...(staff && query.assignee
        ? {
            assignedToId:
              query.assignee === 'me'
                ? viewer.userId
                : query.assignee === 'unassigned'
                  ? null
                  : query.assignee,
          }
        : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.q
        ? /^#?\d{1,9}$/.test(query.q)
          ? { number: Number(query.q.replace('#', '')) }
          : { subject: { contains: query.q, mode: 'insensitive' } }
        : {}),
    };
    const where: Prisma.SupportTicketWhereInput = {
      ...scope,
      ...(query.status === 'active'
        ? { status: { in: ['OPEN', 'PENDING'] } }
        : query.status
          ? { status: query.status }
          : {}),
    };
    const visible: Prisma.SupportTicketMessageWhereInput = staff ? {} : { internal: false };
    const [rows, total, grouped] = await Promise.all([
      this.db.supportTicket.findMany({
        where,
        include: {
          store: { select: { id: true, name: true } },
          openedBy: PERSON,
          assignedTo: PERSON,
          _count: { select: { messages: { where: visible } } },
          messages: {
            where: visible,
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { fromStaff: true },
          },
        },
        // Staff work the oldest waiting ticket first; merchants see their latest first.
        orderBy: staff
          ? [{ priority: 'desc' }, { lastMessageAt: 'asc' }, { id: 'asc' }]
          : [{ lastMessageAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.db.supportTicket.count({ where }),
      this.db.supportTicket.groupBy({ by: ['status'], where: scope, _count: { _all: true } }),
    ]);
    const counts = { OPEN: 0, PENDING: 0, RESOLVED: 0, CLOSED: 0 };
    for (const g of grouped) counts[g.status] = g._count._all;
    return {
      items: rows.map((t) => ({
        id: t.id,
        number: t.number,
        store: t.store,
        subject: t.subject,
        category: t.category as SupportCategory,
        priority: t.priority,
        status: t.status,
        openedBy: t.openedBy,
        assignedTo: t.assignedTo,
        messageCount: t._count.messages,
        lastFromStaff: t.messages[0]?.fromStaff ?? false,
        lastMessageAt: t.lastMessageAt.toISOString(),
        createdAt: t.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      total,
      counts,
    };
  }

  async get(viewer: Viewer, ticketId: string): Promise<SupportTicket> {
    const staff = viewer.kind === 'staff';
    const t = await this.db.supportTicket.findFirst({
      where: { id: ticketId, ...(viewer.kind === 'store' ? { storeId: viewer.storeId } : {}) },
      include: {
        store: { select: { id: true, name: true } },
        openedBy: PERSON,
        assignedTo: PERSON,
        messages: {
          where: staff ? {} : { internal: false },
          orderBy: { createdAt: 'asc' },
          include: {
            author: PERSON,
            attachments: {
              orderBy: { createdAt: 'asc' },
              select: { id: true, filename: true, contentType: true, size: true },
            },
          },
        },
      },
    });
    if (!t) throw new NotFoundException('Ticket not found.');
    const last = t.messages.at(-1);
    return {
      id: t.id,
      number: t.number,
      store: t.store,
      subject: t.subject,
      category: t.category as SupportCategory,
      priority: t.priority,
      status: t.status,
      openedBy: t.openedBy,
      assignedTo: t.assignedTo,
      messageCount: t.messages.length,
      lastFromStaff: last?.fromStaff ?? false,
      lastMessageAt: t.lastMessageAt.toISOString(),
      createdAt: t.createdAt.toISOString(),
      resolvedAt: t.resolvedAt?.toISOString() ?? null,
      messages: t.messages.map((m) => ({
        id: m.id,
        // Merchants see "Support" rather than which staff member answered.
        author: staff || !m.fromStaff ? m.author : null,
        fromStaff: m.fromStaff,
        internal: m.internal,
        body: m.body,
        attachments: m.attachments,
        createdAt: m.createdAt.toISOString(),
      })),
    };
  }

  /** Validates uploads before anything is written. */
  private checkFiles(files: Express.Multer.File[]) {
    if (files.length > SUPPORT_MAX_FILES) {
      throw new BadRequestException(`Attach at most ${SUPPORT_MAX_FILES} files.`);
    }
    return files.map((f) => {
      const filename = cleanFilename(Buffer.from(f.originalname, 'latin1').toString('utf8'));
      if (f.size > SUPPORT_MAX_FILE_BYTES) {
        throw new BadRequestException(`${filename} is larger than 5 MB.`);
      }
      const contentType = sniffSupportFile(f.buffer, filename);
      if (!contentType) {
        throw new BadRequestException(
          `${filename}: only images (PNG, JPEG, WebP, GIF), PDF and text/CSV files can be attached.`,
        );
      }
      return { filename, contentType, data: f.buffer };
    });
  }

  private async addMessage(
    tx: Prisma.TransactionClient,
    ticket: { id: string; storeId: string },
    message: { authorId: string; fromStaff: boolean; internal: boolean; body: string },
    files: { filename: string; contentType: string; data: Buffer }[],
  ) {
    const created = await tx.supportTicketMessage.create({
      data: { ticketId: ticket.id, ...message },
    });
    for (const file of files) {
      const id = randomUUID();
      const storageKey = `stores/${ticket.storeId}/support/${ticket.id}/${id}`;
      await this.storage.put(storageKey, file.data, file.contentType);
      await tx.supportTicketAttachment.create({
        data: {
          id,
          ticketId: ticket.id,
          messageId: created.id,
          storageKey,
          filename: file.filename,
          contentType: file.contentType,
          size: file.data.length,
        },
      });
    }
    return created;
  }

  private ticketUrl(storeId: string, ticketId: string) {
    return `${this.env.ADMIN_PUBLIC_URL}/s/${storeId}/support/${ticketId}`;
  }

  private platformUrl(ticketId: string) {
    return `${this.env.ADMIN_PUBLIC_URL}/platform/support/${ticketId}`;
  }

  async create(
    store: StoreContext,
    user: AuthUser,
    input: z.output<typeof createSupportTicketSchema>,
    uploads: Express.Multer.File[],
  ): Promise<SupportTicket> {
    const files = this.checkFiles(uploads);
    const [storeRow, settings] = await Promise.all([
      this.db.store.findUniqueOrThrow({ where: { id: store.id }, select: { name: true } }),
      this.settings.get(),
    ]);
    const ticket = await this.db.$transaction(async (tx) => {
      const t = await tx.supportTicket.create({
        data: {
          storeId: store.id,
          openedById: user.id,
          subject: input.subject,
          category: input.category,
          priority: input.priority,
        },
      });
      await this.addMessage(
        tx,
        t,
        { authorId: user.id, fromStaff: false, internal: false, body: input.body },
        files,
      );
      if (settings.supportEmail) {
        await this.outbox.enqueueEmail(tx, store.id, {
          to: settings.supportEmail,
          subject: `[#${t.number}] ${input.subject} (${storeRow.name})`,
          text: `${user.name} <${user.email}> opened a ${input.priority.toLowerCase()} priority ticket for ${storeRow.name}.
Category: ${SUPPORT_CATEGORIES.find((c) => c.key === input.category)?.label ?? input.category}

${input.body}

Answer it in the platform console:
${this.platformUrl(t.id)}`,
        });
      }
      return t;
    });
    return this.get({ kind: 'store', storeId: store.id }, ticket.id);
  }

  async merchantReply(
    store: StoreContext,
    user: AuthUser,
    ticketId: string,
    body: string,
    uploads: Express.Multer.File[],
  ): Promise<SupportTicket> {
    const files = this.checkFiles(uploads);
    const t = await this.db.supportTicket.findFirst({
      where: { id: ticketId, storeId: store.id },
      include: { assignedTo: PERSON, store: { select: { name: true } } },
    });
    if (!t) throw new NotFoundException('Ticket not found.');
    if (t.status === 'CLOSED') {
      throw new ConflictException('This ticket is closed. Open a new ticket instead.');
    }
    const settings = await this.settings.get();
    await this.db.$transaction(async (tx) => {
      await this.addMessage(
        tx,
        t,
        { authorId: user.id, fromStaff: false, internal: false, body },
        files,
      );
      // A merchant reply always puts the ticket back in support's queue.
      await tx.supportTicket.update({
        where: { id: t.id },
        data: { status: 'OPEN', resolvedAt: null, lastMessageAt: new Date() },
      });
      const to = t.assignedTo?.email ?? settings.supportEmail;
      if (to) {
        await this.outbox.enqueueEmail(tx, t.storeId, {
          to,
          subject: `[#${t.number}] New reply: ${t.subject} (${t.store.name})`,
          text: `${user.name} replied:

${body}

${this.platformUrl(t.id)}`,
        });
      }
    });
    return this.get({ kind: 'store', storeId: store.id }, t.id);
  }

  async merchantResolve(store: StoreContext, ticketId: string): Promise<SupportTicket> {
    const updated = await this.db.supportTicket.updateMany({
      where: { id: ticketId, storeId: store.id, status: { in: ['OPEN', 'PENDING'] } },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });
    if (updated.count === 0) {
      const exists = await this.db.supportTicket.count({
        where: { id: ticketId, storeId: store.id },
      });
      if (!exists) throw new NotFoundException('Ticket not found.');
    }
    return this.get({ kind: 'store', storeId: store.id }, ticketId);
  }

  async staffReply(
    user: AuthUser,
    ticketId: string,
    input: z.output<typeof supportReplySchema>,
    uploads: Express.Multer.File[],
  ): Promise<SupportTicket> {
    const files = this.checkFiles(uploads);
    const t = await this.db.supportTicket.findUnique({
      where: { id: ticketId },
      include: { openedBy: PERSON, store: { select: { name: true, contactEmail: true } } },
    });
    if (!t) throw new NotFoundException('Ticket not found.');
    const status: SupportStatus | undefined =
      input.status ?? (input.internal ? undefined : 'PENDING');
    await this.db.$transaction(async (tx) => {
      await this.addMessage(
        tx,
        t,
        { authorId: user.id, fromStaff: true, internal: input.internal, body: input.body },
        files,
      );
      await tx.supportTicket.update({
        where: { id: t.id },
        data: {
          ...(status ? statusFields(status) : {}),
          ...(input.internal ? {} : { lastMessageAt: new Date() }),
          // Answering an unassigned ticket takes it.
          ...(t.assignedToId ? {} : { assignedToId: user.id }),
        },
      });
      if (!input.internal) {
        await this.outbox.enqueueEmail(tx, t.storeId, {
          to: t.openedBy?.email ?? t.store.contactEmail,
          subject: `[#${t.number}] Support replied: ${t.subject}`,
          text: `Hi ${t.openedBy?.name ?? 'there'},

Platform support replied to your ticket about ${t.store.name}:

${input.body}

Reply or mark it resolved in your admin:
${this.ticketUrl(t.storeId, t.id)}`,
        });
      }
    });
    return this.get({ kind: 'staff', userId: user.id }, t.id);
  }

  async staffUpdate(
    user: AuthUser,
    ticketId: string,
    input: z.output<typeof updateSupportTicketSchema>,
    meta: RequestMeta,
  ): Promise<SupportTicket> {
    const t = await this.db.supportTicket.findUnique({ where: { id: ticketId } });
    if (!t) throw new NotFoundException('Ticket not found.');
    if (input.assignedToId) {
      const staff = await this.db.user.count({
        where: { id: input.assignedToId, platformRole: { in: ['SUPER_ADMIN', 'SUPPORT'] } },
      });
      if (!staff) throw new BadRequestException('Tickets can only be assigned to platform staff.');
    }
    await this.db.$transaction([
      this.db.supportTicket.update({
        where: { id: t.id },
        data: {
          ...(input.status ? statusFields(input.status) : {}),
          ...(input.priority ? { priority: input.priority } : {}),
          ...(input.assignedToId !== undefined ? { assignedToId: input.assignedToId } : {}),
        },
      }),
      this.db.platformAuditLog.create({
        data: {
          actorUserId: user.id,
          action: 'support_ticket.updated',
          targetType: 'support_ticket',
          targetId: t.id,
          data: { number: t.number, ...input },
          ipAddress: meta.ipAddress,
        },
      }),
    ]);
    return this.get({ kind: 'staff', userId: user.id }, t.id);
  }

  async staff(): Promise<SupportStaff> {
    const rows = await this.db.user.findMany({
      where: { platformRole: { in: ['SUPER_ADMIN', 'SUPPORT'] }, disabledAt: null },
      select: { id: true, name: true, email: true, platformRole: true },
      orderBy: { name: 'asc' },
    });
    return rows.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.platformRole }));
  }

  /** Streams an attachment as a download (never rendered inline by the browser). */
  async download(viewer: Viewer, ticketId: string, attachmentId: string, res: Response) {
    const a = await this.db.supportTicketAttachment.findFirst({
      where: {
        id: attachmentId,
        ticketId,
        ticket: viewer.kind === 'store' ? { storeId: viewer.storeId } : {},
        ...(viewer.kind === 'store' ? { message: { internal: false } } : {}),
      },
    });
    if (!a) throw new NotFoundException('Attachment not found.');
    const data = await this.storage.get(a.storageKey);
    if (!data) throw new NotFoundException('Attachment not found.');
    res
      .status(200)
      .type(a.contentType)
      .set({
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(a.filename)}`,
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'X-Content-Type-Options': 'nosniff',
      })
      .send(data);
  }
}

function statusFields(status: SupportStatus) {
  return {
    status,
    resolvedAt: status === 'RESOLVED' || status === 'CLOSED' ? new Date() : null,
  };
}

const uploads = () =>
  UseInterceptors(
    FilesInterceptor('files', SUPPORT_MAX_FILES, {
      limits: { fileSize: SUPPORT_MAX_FILE_BYTES, files: SUPPORT_MAX_FILES, fields: 10 },
    }),
  );

/** Merchant side: any member of the store, even while it is suspended, unpaid or closed. */
@ApiTags('Support')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@AllowSuspendedStore()
@AllowBillingLocked()
@AllowClosedStore()
@Controller('admin/stores/:storeId/support/tickets')
export class StoreSupportController {
  constructor(private readonly support: SupportService) {}

  @Get()
  list(
    @CurrentStore() store: StoreContext,
    @Query(new ZodPipe(supportTicketQuerySchema)) query: z.output<typeof supportTicketQuerySchema>,
  ) {
    return this.support.list({ kind: 'store', storeId: store.id }, query);
  }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data')
  @uploads()
  create(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(createSupportTicketSchema)) body: z.output<typeof createSupportTicketSchema>,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ) {
    return this.support.create(store, user, body, files ?? []);
  }

  @Get(':ticketId')
  get(@CurrentStore() store: StoreContext, @Param('ticketId', UuidParam) ticketId: string) {
    return this.support.get({ kind: 'store', storeId: store.id }, ticketId);
  }

  @Post(':ticketId/messages')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data')
  @uploads()
  reply(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('ticketId', UuidParam) ticketId: string,
    @Body(new ZodPipe(supportReplySchema)) body: z.output<typeof supportReplySchema>,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ) {
    // Merchants cannot write internal notes or set a status: those fields are ignored.
    return this.support.merchantReply(store, user, ticketId, body.body, files ?? []);
  }

  @Post(':ticketId/resolve')
  resolve(@CurrentStore() store: StoreContext, @Param('ticketId', UuidParam) ticketId: string) {
    return this.support.merchantResolve(store, ticketId);
  }

  @Get(':ticketId/attachments/:attachmentId')
  download(
    @CurrentStore() store: StoreContext,
    @Param('ticketId', UuidParam) ticketId: string,
    @Param('attachmentId', UuidParam) attachmentId: string,
    @Res() res: Response,
  ) {
    return this.support.download({ kind: 'store', storeId: store.id }, ticketId, attachmentId, res);
  }
}

/** Platform side: SUPER_ADMIN and SUPPORT staff both answer tickets. */
@ApiTags('Platform')
@ApiBearerAuth()
@UseGuards(PlatformAdminGuard)
@Controller('platform/support')
export class PlatformSupportController {
  constructor(private readonly support: SupportService) {}

  @Get('tickets')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodPipe(supportTicketQuerySchema)) query: z.output<typeof supportTicketQuerySchema>,
  ) {
    return this.support.list({ kind: 'staff', userId: user.id }, query);
  }

  @Get('staff')
  staff() {
    return this.support.staff();
  }

  @Get('tickets/:ticketId')
  get(@CurrentUser() user: AuthUser, @Param('ticketId', UuidParam) ticketId: string) {
    return this.support.get({ kind: 'staff', userId: user.id }, ticketId);
  }

  @Post('tickets/:ticketId/messages')
  @AllowSupportStaffWrites()
  @ApiConsumes('multipart/form-data')
  @uploads()
  reply(
    @CurrentUser() user: AuthUser,
    @Param('ticketId', UuidParam) ticketId: string,
    @Body(new ZodPipe(supportReplySchema)) body: z.output<typeof supportReplySchema>,
    @UploadedFiles() files: Express.Multer.File[] | undefined,
  ) {
    return this.support.staffReply(user, ticketId, body, files ?? []);
  }

  @Patch('tickets/:ticketId')
  @AllowSupportStaffWrites()
  update(
    @CurrentUser() user: AuthUser,
    @Param('ticketId', UuidParam) ticketId: string,
    @Body(new ZodPipe(updateSupportTicketSchema)) body: z.output<typeof updateSupportTicketSchema>,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.support.staffUpdate(user, ticketId, body, meta);
  }

  @Get('tickets/:ticketId/attachments/:attachmentId')
  download(
    @CurrentUser() user: AuthUser,
    @Param('ticketId', UuidParam) ticketId: string,
    @Param('attachmentId', UuidParam) attachmentId: string,
    @Res() res: Response,
  ) {
    return this.support.download({ kind: 'staff', userId: user.id }, ticketId, attachmentId, res);
  }
}

@Module({
  controllers: [StoreSupportController, PlatformSupportController],
  providers: [SupportService, OutboxService, PlatformAdminGuard],
})
export class SupportModule {}
