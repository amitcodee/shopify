import {
  Body,
  type CanActivate,
  Controller,
  type ExecutionContext,
  ForbiddenException,
  Get,
  HttpCode,
  Inject,
  Injectable,
  Param,
  Post,
  Put,
  Query,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  paginationQuerySchema,
  planInputSchema,
  platformNotificationsQuerySchema,
  platformPaymentQuerySchema,
  type PlatformSettings,
  platformSettingsSchema,
  platformStoreQuerySchema,
  setStorePlanInputSchema,
  suspendStoreInputSchema,
} from '@repo/contracts';
import { z } from 'zod';
import type { AppRequest, AuthUser, RequestMeta } from '../common/request.js';
import { CurrentUser, ReqMeta } from '../common/request.js';
import { UuidParam } from '../common/uuid-param.pipe.js';
import { ENV, type Env, requirePlatform2fa } from '../config/env.js';
import { ApiZodBody, ZodPipe } from '../common/zod.js';
import { PlatformAdminService } from './platform-admin.service.js';

/**
 * SUPER_ADMIN: full access. SUPPORT: read-only. Everyone else: forbidden. When required
 * (default in production), platform staff must have two-factor authentication enabled.
 */
const SUPPORT_WRITES = 'platform:supportWrites';

/** Lets SUPPORT staff use a write route too (answering support tickets), not only GETs. */
export const AllowSupportStaffWrites = () => SetMetadata(SUPPORT_WRITES, true);

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AppRequest>();
    const role = req.auth?.user.platformRole;
    if (
      (role === 'SUPER_ADMIN' || role === 'SUPPORT') &&
      requirePlatform2fa(this.env) &&
      !req.auth?.user.twoFactorEnabled
    ) {
      throw new ForbiddenException('Enable two-factor authentication to use the platform console.');
    }
    if (role === 'SUPER_ADMIN') return true;
    if (role === 'SUPPORT' && req.method === 'GET') return true;
    if (
      role === 'SUPPORT' &&
      this.reflector.getAllAndOverride<boolean>(SUPPORT_WRITES, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }
    throw new ForbiddenException('Platform administrators only.');
  }
}

const userQuerySchema = paginationQuerySchema.extend({ q: z.string().trim().max(100).optional() });

@ApiTags('Platform')
@ApiBearerAuth()
@UseGuards(PlatformAdminGuard)
@Controller('platform')
export class PlatformAdminController {
  constructor(private readonly platform: PlatformAdminService) {}

  @Get('overview')
  overview() {
    return this.platform.overview();
  }

  /** New stores, users and support tickets since the admin last opened those lists. */
  @Get('notifications')
  notifications(
    @Query(new ZodPipe(platformNotificationsQuerySchema))
    query: z.output<typeof platformNotificationsQuerySchema>,
  ) {
    return this.platform.notifications(query);
  }

  @Get('system')
  system() {
    return this.platform.system();
  }

  @Get('stores')
  stores(
    @Query(new ZodPipe(platformStoreQuerySchema)) query: z.output<typeof platformStoreQuerySchema>,
  ) {
    return this.platform.stores(query);
  }

  @Get('stores/:storeId')
  store(@Param('storeId', UuidParam) storeId: string) {
    return this.platform.storeDetail(storeId);
  }

  @Get('payments')
  payments(
    @Query(new ZodPipe(platformPaymentQuerySchema))
    query: z.output<typeof platformPaymentQuerySchema>,
  ) {
    return this.platform.payments(query);
  }

  @Post('stores/:storeId/suspend')
  @HttpCode(204)
  @ApiZodBody(suspendStoreInputSchema)
  suspend(
    @Param('storeId', UuidParam) storeId: string,
    @Body(new ZodPipe(suspendStoreInputSchema)) body: z.output<typeof suspendStoreInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.setStoreStatus(storeId, true, body.reason, user, meta);
  }

  @Post('stores/:storeId/reactivate')
  @HttpCode(204)
  reactivate(
    @Param('storeId', UuidParam) storeId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.setStoreStatus(storeId, false, null, user, meta);
  }

  @Put('stores/:storeId/plan')
  @HttpCode(204)
  @ApiZodBody(setStorePlanInputSchema)
  setPlan(
    @Param('storeId', UuidParam) storeId: string,
    @Body(new ZodPipe(setStorePlanInputSchema)) body: z.output<typeof setStorePlanInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.setStorePlan(storeId, body, user, meta);
  }

  @Get('plans')
  plans() {
    return this.platform.listPlans();
  }

  @Post('plans')
  @ApiZodBody(planInputSchema)
  createPlan(
    @Body(new ZodPipe(planInputSchema)) body: z.output<typeof planInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.savePlan(null, body, user, meta);
  }

  @Put('plans/:planId')
  @ApiZodBody(planInputSchema)
  updatePlan(
    @Param('planId', UuidParam) planId: string,
    @Body(new ZodPipe(planInputSchema)) body: z.output<typeof planInputSchema>,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.savePlan(planId, body, user, meta);
  }

  @Get('users')
  users(@Query(new ZodPipe(userQuerySchema)) query: z.output<typeof userQuerySchema>) {
    return this.platform.users(query.q, query.page, query.pageSize);
  }

  @Get('users/:userId')
  user(@Param('userId', UuidParam) userId: string) {
    return this.platform.userDetail(userId);
  }

  @Post('users/:userId/disable')
  @HttpCode(204)
  disable(
    @Param('userId', UuidParam) userId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.setUserDisabled(userId, true, user, meta);
  }

  @Post('users/:userId/enable')
  @HttpCode(204)
  enable(
    @Param('userId', UuidParam) userId: string,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.setUserDisabled(userId, false, user, meta);
  }

  @Get('settings')
  settings(): Promise<PlatformSettings> {
    return this.platform.getSettings();
  }

  @Put('settings')
  @ApiZodBody(platformSettingsSchema)
  saveSettings(
    @Body(new ZodPipe(platformSettingsSchema)) body: PlatformSettings,
    @CurrentUser() user: AuthUser,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.platform.saveSettings(body, user, meta);
  }

  @Get('audit-logs')
  audit(@Query(new ZodPipe(paginationQuerySchema)) query: z.output<typeof paginationQuerySchema>) {
    return this.platform.auditLog(query.page, query.pageSize);
  }
}
