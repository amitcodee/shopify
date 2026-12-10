import {
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  type AdminCustomer,
  type AdminCustomerDetail,
  adminCustomerInputSchema,
  type Paginated,
  productListQuerySchema,
} from '@repo/contracts';
import { Prisma } from '@repo/db';
import { z } from 'zod';
import { AuditService } from '../audit/audit.service.js';
import type { AuthUser, RequestMeta, StoreContext } from '../common/request.js';
import { CurrentStore, CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { TenantDb } from '../database/database.module.js';
import { lineImageUrls } from '../orders/line-images.js';
import { MediaUrls } from '../storage/storage.module.js';
import { toListItem } from '../orders/orders.service.js';
import { RequirePermission, StoreAccessGuard } from '../tenancy/store-access.guard.js';

const customerQuerySchema = productListQuerySchema
  .pick({ q: true, page: true, pageSize: true })
  .extend({ tag: z.string().trim().toLowerCase().max(40).optional() });
type CustomerQuery = z.output<typeof customerQuerySchema>;
type CustomerInput = z.output<typeof adminCustomerInputSchema>;

const PAID = ['PAID', 'PARTIALLY_REFUNDED'] as const;

@Injectable()
export class AdminCustomersService {
  constructor(
    private readonly tenantDb: TenantDb,
    private readonly audit: AuditService,
    private readonly media: MediaUrls,
  ) {}

  async list(storeId: string, query: CustomerQuery): Promise<Paginated<AdminCustomer>> {
    const where: Prisma.CustomerWhereInput = { storeId };
    if (query.q) {
      where.OR = [
        { email: { contains: query.q, mode: 'insensitive' } },
        { name: { contains: query.q, mode: 'insensitive' } },
        { phone: { contains: query.q.trim() } },
        { tags: { has: query.q.trim().toLowerCase() } },
      ];
    }
    if (query.tag) where.tags = { has: query.tag };
    return this.tenantDb.run(storeId, async (tx) => {
      const [rows, total] = await Promise.all([
        tx.customer.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
        }),
        tx.customer.count({ where }),
      ]);
      // Totals in the store currency (orders paid in other currencies are converted back).
      const ids = rows.map((r) => r.id);
      const stats = ids.length
        ? await tx.$queryRaw<{ customerId: string; orders: number; spent: number }[]>`
            SELECT "customerId", COUNT(*)::int AS orders,
                   COALESCE(ROUND(SUM(total / "exchangeRate")), 0)::int AS spent
            FROM "Order"
            WHERE "storeId" = ${storeId}::uuid AND "customerId" = ANY(${ids}::uuid[])
              AND "financialStatus" IN ('PAID', 'PARTIALLY_REFUNDED')
            GROUP BY "customerId"`
        : [];
      const byCustomer = new Map(stats.map((s) => [s.customerId, s]));
      return {
        items: rows.map((c) => ({
          id: c.id,
          email: c.email,
          name: c.name,
          phone: c.phone,
          hasAccount: c.passwordHash !== null,
          acceptsMarketing: c.acceptsMarketing,
          tags: c.tags,
          ordersCount: byCustomer.get(c.id)?.orders ?? 0,
          totalSpent: byCustomer.get(c.id)?.spent ?? 0,
          createdAt: c.createdAt.toISOString(),
        })),
        page: query.page,
        pageSize: query.pageSize,
        total,
      };
    });
  }

  async get(storeId: string, customerId: string): Promise<AdminCustomerDetail> {
    return this.tenantDb.run(storeId, async (tx) => {
      const customer = await tx.customer.findFirst({ where: { id: customerId, storeId } });
      if (!customer) throw new NotFoundException('Customer not found.');
      const orders = await tx.order.findMany({
        where: { storeId, customerId },
        include: { lines: true, customer: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      const paid = orders.filter((o) => (PAID as readonly string[]).includes(o.financialStatus));
      const [addresses, saved] = await Promise.all([
        tx.customerAddress.findMany({
          where: { storeId, customerId },
          orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        }),
        tx.wishlistItem.findMany({
          where: { storeId, customerId },
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: { product: { select: { id: true, title: true, handle: true } } },
        }),
      ]);
      const images = await lineImageUrls(
        tx,
        this.media,
        saved.map((w) => ({ productId: w.productId, variantId: null })),
      );
      return {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        phone: customer.phone,
        hasAccount: customer.passwordHash !== null,
        acceptsMarketing: customer.acceptsMarketing,
        tags: customer.tags,
        note: customer.note,
        addresses: addresses.map((a) => ({
          id: a.id,
          label: a.label,
          name: a.name,
          phone: a.phone,
          line1: a.line1,
          line2: a.line2,
          city: a.city,
          region: a.region,
          postalCode: a.postalCode,
          country: a.country,
          isDefault: a.isDefault,
        })),
        wishlist: saved.map((w) => ({
          id: w.product.id,
          title: w.product.title,
          handle: w.product.handle,
          imageUrl: images.get(`${w.productId}:`) ?? null,
        })),
        ordersCount: paid.length,
        totalSpent: paid.reduce((s, o) => s + o.total, 0),
        createdAt: customer.createdAt.toISOString(),
        orders: orders.map(toListItem),
        reviewEmailsOptOutAt: customer.reviewEmailsOptOutAt?.toISOString() ?? null,
      };
    });
  }

  /** A customer added by staff (phone order, wholesale buyer, import): no account, no email. */
  async create(
    storeId: string,
    input: CustomerInput,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<AdminCustomerDetail> {
    const id = await this.tenantDb.run(storeId, async (tx) => {
      try {
        const created = await tx.customer.create({
          data: {
            storeId,
            email: input.email,
            name: input.name ?? null,
            phone: input.phone ?? null,
            note: input.note || null,
            tags: input.tags,
            acceptsMarketing: input.acceptsMarketing,
          },
        });
        await this.record(tx, storeId, actor, 'customer.created', created.id, meta);
        return created.id;
      } catch (error) {
        throw duplicateEmail(error) ?? error;
      }
    });
    return this.get(storeId, id);
  }

  async update(
    storeId: string,
    customerId: string,
    input: CustomerInput,
    actor: AuthUser,
    meta: RequestMeta,
  ): Promise<AdminCustomerDetail> {
    await this.tenantDb.run(storeId, async (tx) => {
      const customer = await tx.customer.findFirst({ where: { id: customerId, storeId } });
      if (!customer) throw new NotFoundException('Customer not found.');
      if (customer.disabledAt && customer.email.endsWith('@invalid')) {
        throw new ConflictException('This customer was redacted and cannot be edited.');
      }
      try {
        await tx.customer.update({
          where: { id: customerId },
          data: {
            email: input.email,
            name: input.name ?? null,
            phone: input.phone ?? null,
            note: input.note || null,
            tags: input.tags,
            acceptsMarketing: input.acceptsMarketing,
          },
        });
      } catch (error) {
        throw duplicateEmail(error) ?? error;
      }
      // A changed sign-in email ends the customer's sessions (they sign in with the new one).
      if (input.email !== customer.email) {
        await tx.customerSession.deleteMany({ where: { customerId, storeId } });
      }
      await this.record(tx, storeId, actor, 'customer.updated', customerId, meta);
    });
    return this.get(storeId, customerId);
  }

  private record(
    tx: Prisma.TransactionClient,
    storeId: string,
    actor: AuthUser,
    action: string,
    customerId: string,
    meta: RequestMeta,
  ) {
    return this.audit.record(tx, {
      storeId,
      actorUserId: actor.id,
      action,
      entityType: 'customer',
      entityId: customerId,
      meta,
    });
  }
}

function duplicateEmail(error: unknown): ConflictException | null {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
    ? new ConflictException('Another customer already uses this email address.')
    : null;
}

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(StoreAccessGuard)
@Controller('admin/stores/:storeId/customers')
export class AdminCustomersController {
  constructor(private readonly customers: AdminCustomersService) {}

  @Get()
  @RequirePermission('customers:read')
  list(
    @CurrentStore() store: StoreContext,
    @Query(new ZodPipe(customerQuerySchema)) query: CustomerQuery,
  ): Promise<Paginated<AdminCustomer>> {
    return this.customers.list(store.id, query);
  }

  @Post()
  @RequirePermission('customers:write')
  @ApiZodBody(adminCustomerInputSchema)
  create(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(adminCustomerInputSchema)) body: CustomerInput,
    @ReqMeta() meta: RequestMeta,
  ): Promise<AdminCustomerDetail> {
    return this.customers.create(store.id, body, user, meta);
  }

  @Put(':customerId')
  @RequirePermission('customers:write')
  @ApiZodBody(adminCustomerInputSchema)
  update(
    @CurrentStore() store: StoreContext,
    @CurrentUser() user: AuthUser,
    @Param('customerId', UuidParam) customerId: string,
    @Body(new ZodPipe(adminCustomerInputSchema)) body: CustomerInput,
    @ReqMeta() meta: RequestMeta,
  ): Promise<AdminCustomerDetail> {
    return this.customers.update(store.id, customerId, body, user, meta);
  }

  @Get(':customerId')
  @RequirePermission('customers:read')
  get(
    @CurrentStore() store: StoreContext,
    @Param('customerId', UuidParam) customerId: string,
  ): Promise<AdminCustomerDetail> {
    return this.customers.get(store.id, customerId);
  }
}
