import { Query } from '@nestjs/cqrs';
import { IOverviewAnalytics } from '../../interfaces';

export class GetOverviewQuery extends Query<IOverviewAnalytics> {}
