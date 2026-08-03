import { Controller, Get, Param, Query } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Roles } from '@/modules/auth/decorators';
import { RoleEnum } from '@/modules/auth/enums';
import { TimeseriesQueryDto } from '../dto/timeseries-query.dto';
import {
  IApplicationAnalytics,
  IEngagementAnalytics,
  IOrganisationAnalytics,
  IOverviewAnalytics,
  IQuestAnalytics,
  ITimeseriesPoint
} from '../interfaces';
import {
  GetApplicationAnalyticsQuery,
  GetEngagementAnalyticsQuery,
  GetOrganisationAnalyticsQuery,
  GetOverviewQuery,
  GetQuestAnalyticsQuery,
  GetTimeseriesQuery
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

  @Get('timeseries')
  getTimeseries(@Query() dto: TimeseriesQueryDto): Promise<ITimeseriesPoint[]> {
    return this.queryBus.execute(new GetTimeseriesQuery(dto.metric, dto.period));
  }

  @Get('organisations/:organisationId')
  getOrganisationAnalytics(@Param('organisationId') organisationId: string): Promise<IOrganisationAnalytics> {
    return this.queryBus.execute(new GetOrganisationAnalyticsQuery(organisationId));
  }
}
