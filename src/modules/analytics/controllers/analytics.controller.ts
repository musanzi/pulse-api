import { Controller, Get } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Roles } from '@/modules/auth/decorators';
import { RoleEnum } from '@/modules/auth/enums';
import {
  IApplicationAnalytics,
  IEngagementAnalytics,
  IOverviewAnalytics,
  IQuestAnalytics
} from '../interfaces';
import {
  GetApplicationAnalyticsQuery,
  GetEngagementAnalyticsQuery,
  GetOverviewQuery,
  GetQuestAnalyticsQuery
} from '../queries';

// The whole analytics surface is admin-only.
@Controller('admin/analytics')
@Roles([RoleEnum.ADMIN])
export class AnalyticsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('overview')
  getOverview(): Promise<IOverviewAnalytics> {
    return this.queryBus.execute(new GetOverviewQuery());
  }

  @Get('quests')
  getQuestAnalytics(): Promise<IQuestAnalytics> {
    return this.queryBus.execute(new GetQuestAnalyticsQuery());
  }

  @Get('applications')
  getApplicationAnalytics(): Promise<IApplicationAnalytics> {
    return this.queryBus.execute(new GetApplicationAnalyticsQuery());
  }

  @Get('engagement')
  getEngagementAnalytics(): Promise<IEngagementAnalytics> {
    return this.queryBus.execute(new GetEngagementAnalyticsQuery());
  }
}
