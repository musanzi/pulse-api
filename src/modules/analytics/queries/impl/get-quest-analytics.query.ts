import { Query } from '@nestjs/cqrs';
import { IQuestAnalytics } from '../../interfaces';

export class GetQuestAnalyticsQuery extends Query<IQuestAnalytics> {}
