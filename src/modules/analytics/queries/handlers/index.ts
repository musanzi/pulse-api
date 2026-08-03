import { Provider } from '@nestjs/common';
import { GetOverviewHandler } from './get-overview.handler';
import { GetQuestAnalyticsHandler } from './get-quest-analytics.handler';
import { GetApplicationAnalyticsHandler } from './get-application-analytics.handler';
import { GetEngagementAnalyticsHandler } from './get-engagement-analytics.handler';
import { GetTimeseriesHandler } from './get-timeseries.handler';
import { GetOrganisationAnalyticsHandler } from './get-organisation-analytics.handler';
import { GetAuditLogHandler } from './get-audit-log.handler';

export const QueryHandlers: Provider[] = [
  GetOverviewHandler,
  GetQuestAnalyticsHandler,
  GetApplicationAnalyticsHandler,
  GetEngagementAnalyticsHandler,
  GetTimeseriesHandler,
  GetOrganisationAnalyticsHandler,
  GetAuditLogHandler
];
