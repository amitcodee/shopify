import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { type Permission, type PlanFeature, permissionsForRole } from '@repo/contracts';
import { isUuid, type PrismaClient, withTenant } from '@repo/db';
import type { AppRequest } from '../common/request.js';
import { APP_DB } from '../database/database.module.js';
import { PlanFeatureError, planHasFeature } from '../platform/plans.service.js';

const REQUIRED_PERMISSION = 'tenancy:requiredPermission';
const ALLOW_SUSPENDED = 'tenancy:allowSuspended';
const ALLOW_BILLING_LOCKED = 'tenancy:allowBillingLocked';
const ALLOW_CLOSED = 'tenancy:allowClosed';
const REQUIRED_FEATURE = 'tenancy:requiredFeature';

/** Requires the caller's role in the target store to grant `permission`. */
export const RequirePermission = (permission: Permission) =>
  SetMetadata(REQUIRED_PERMISSION, permission);

/** Requires the store's plan to include a paid feature (402 feature_not_in_plan otherwise). */
export const RequireFeature = (feature: PlanFeature) => SetMetadata(REQUIRED_FEATURE, feature);

/** Lets a read-only route work while the store is suspended (so the UI can explain why). */
export const AllowSuspendedStore = () => SetMetadata(ALLOW_SUSPENDED, true);

/** Lets a route work while billing has locked the store (billing pages, closing the store). */
export const AllowBillingLocked = () => SetMetadata(ALLOW_BILLING_LOCKED, true);

/** Lets a route work for a store its owner closed (reopening it, reading its details). */
export const AllowClosedStore = () => SetMetadata(ALLOW_CLOSED, true);

/** HTTP 402 with a machine-readable code so the admin can send the merchant to billing. */
export class BillingRequiredException extends HttpException {
  constructor() {
    super(
      {
        title: 'Subscription required',
        code: 'billing_required',
        detail:
          'Your trial has ended or your subscription lapsed. Choose a plan to keep using your store.',
      },
      402,
    );
  }
}

/**
 * Authorizes `/admin/stores/:storeId/*`. The URL store id is only a request: it is honoured
 * only if the signed-in user is a member of that store. Non-members get 404 (not 403) so store
 * ids cannot be probed. Sets `req.store` for downstream handlers.
 */
@Injectable()
export class StoreAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(APP_DB) private readonly db: PrismaClient,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AppRequest>();
    const storeId = req.params.storeId;
    const userId = req.auth?.user.id;
    if (!userId || !isUuid(storeId)) throw new NotFoundException('Store not found.');

    const member =
      (await this.db.storeMember.findUnique({
        where: { storeId_userId: { storeId, userId } },
        include: { store: { select: STORE_FIELDS } },
      })) ?? (await this.supportAccess(req, storeId, userId));
    if (!member) throw new NotFoundException('Store not found.');

    const targets = [context.getHandler(), context.getClass()];
    if (
      member.store.status === 'SUSPENDED' &&
      !this.reflector.getAllAndOverride<boolean>(ALLOW_SUSPENDED, targets)
    ) {
      throw new ForbiddenException('This store is suspended. Contact platform support.');
    }
    if (
      member.store.status === 'CLOSED' &&
      !this.reflector.getAllAndOverride<boolean>(ALLOW_CLOSED, targets)
    ) {
      throw new ForbiddenException('This store is closed. Reopen it to make changes.');
    }
    if (
      member.store.billingLocked &&
      member.store.status === 'ACTIVE' &&
      !this.reflector.getAllAndOverride<boolean>(ALLOW_BILLING_LOCKED, targets) &&
      !this.reflector.getAllAndOverride<boolean>(ALLOW_SUSPENDED, targets)
    ) {
      throw new BillingRequiredException();
    }

    // An access token acts as staff with its own permissions, capped by its creator's role.
    const apiToken = req.auth?.apiToken;
    if (apiToken && apiToken.storeId !== storeId) throw new NotFoundException('Store not found.');
    const rolePermissions = permissionsForRole(member.role, member.permissions);
    const permissions = apiToken
      ? rolePermissions.filter((p) => apiToken.permissions.includes(p))
      : rolePermissions;
    const required = this.reflector.getAllAndOverride<Permission | undefined>(
      REQUIRED_PERMISSION,
      targets,
    );
    if (required && !permissions.includes(required)) {
      throw new ForbiddenException(`Your role does not allow this action (${required}).`);
    }

    // Paid features: the route's own, and the developer API for any access-token request (so a
    // downgrade stops existing tokens at once; they work again after upgrading).
    const features = new Set<PlanFeature>();
    const feature = this.reflector.getAllAndOverride<PlanFeature | undefined>(
      REQUIRED_FEATURE,
      targets,
    );
    if (feature) features.add(feature);
    if (apiToken) features.add('developer_api');
    for (const f of features) {
      const included = await withTenant(this.db, storeId, (tx) => planHasFeature(tx, storeId, f));
      if (!included) throw new PlanFeatureError(f);
    }

    req.store = {
      id: storeId,
      role: apiToken ? 'STAFF' : member.role,
      permissions,
      currency: member.store.currency,
      ...('expiresAt' in member ? { platformAccess: { expiresAt: member.expiresAt } } : {}),
    };
    return true;
  }

  /**
   * A super admin who is not a member may enter a store through an unexpired support access
   * grant (started from the platform console, audited, owner emailed). They act with the ADMIN
   * role, so owner-only actions (billing, ownership, closing the store) stay out of reach. Never
   * for API tokens.
   */
  private async supportAccess(req: AppRequest, storeId: string, userId: string) {
    if (req.auth?.apiToken || req.auth?.user.platformRole !== 'SUPER_ADMIN') return null;
    const grant = await this.db.platformStoreAccess.findFirst({
      where: { storeId, userId, endedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
      select: { expiresAt: true, store: { select: STORE_FIELDS } },
    });
    if (!grant) return null;
    return {
      role: 'ADMIN' as const,
      permissions: [] as string[],
      store: grant.store,
      expiresAt: grant.expiresAt,
    };
  }
}

const STORE_FIELDS = { status: true, currency: true, billingLocked: true } as const;
