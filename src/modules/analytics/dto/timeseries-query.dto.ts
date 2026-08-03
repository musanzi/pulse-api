import { IsEnum } from 'class-validator';
import { AnalyticsMetric, AnalyticsPeriod } from '../enums';

export class TimeseriesQueryDto {
  @IsEnum(AnalyticsMetric)
  metric: AnalyticsMetric;

  @IsEnum(AnalyticsPeriod)
  period: AnalyticsPeriod;
}
