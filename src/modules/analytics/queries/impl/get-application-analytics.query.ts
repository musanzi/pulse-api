import { Query } from '@nestjs/cqrs';
import { IApplicationAnalytics } from '../../interfaces';

export class GetApplicationAnalyticsQuery extends Query<IApplicationAnalytics> {}
