import { BadRequestException, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import { User } from '@/modules/users/entities/user.entity';
import { AnalyticsMetric } from '../../enums';
import { ITimeseriesPoint } from '../../interfaces';
import { GetTimeseriesQuery } from '../impl';

interface IBucketRow {
  bucket: Date | string;
  count: string;
}

@QueryHandler(GetTimeseriesQuery)
export class GetTimeseriesHandler implements IQueryHandler<GetTimeseriesQuery, ITimeseriesPoint[]> {
  private readonly logger = new Logger(GetTimeseriesHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute(query: GetTimeseriesQuery): Promise<ITimeseriesPoint[]> {
    const { metric, period } = query;

    try {
      // Which table is counted depends on the metric; the time bucket is the same shape.
      const target = metric === AnalyticsMetric.SIGNUPS ? User : Application;

      const rows = await this.dataSource
        .getRepository(target)
        .createQueryBuilder('entity')
        .select('date_trunc(:period, "entity"."createdAt")', 'bucket')
        .addSelect('COUNT(*)', 'count')
        .setParameters({ period })
        .groupBy('bucket')
        .orderBy('bucket', 'ASC')
        .getRawMany<IBucketRow>();

      return rows.map((row) => ({
        period: row.bucket instanceof Date ? row.bucket.toISOString() : String(row.bucket),
        count: Number(row.count)
      }));
    } catch (error) {
      this.logger.error(
        `Get timeseries failed metric="${metric}" period="${period}": ${error instanceof Error ? error.message : String(error)}`
      );
      throw new BadRequestException('Statistiques introuvables');
    }
  }
}
