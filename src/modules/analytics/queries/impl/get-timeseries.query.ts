import { Query } from '@nestjs/cqrs';
import { AnalyticsMetric, AnalyticsPeriod } from '../../enums';
import { ITimeseriesPoint } from '../../interfaces';

export class GetTimeseriesQuery extends Query<ITimeseriesPoint[]> {
  constructor(
    public readonly metric: AnalyticsMetric,
    public readonly period: AnalyticsPeriod
  ) {
    super();
  }
}
