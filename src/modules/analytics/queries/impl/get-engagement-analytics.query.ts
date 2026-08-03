import { Query } from '@nestjs/cqrs';
import { IEngagementAnalytics } from '../../interfaces';

export class GetEngagementAnalyticsQuery extends Query<IEngagementAnalytics> {}
