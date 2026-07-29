import { BadRequestException, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import { ApplicationStatus } from '@/modules/applications/enums';
import { toGroupedCounts } from '../../helpers';
import { IApplicationAnalytics, IRawCount } from '../../interfaces';
import { GetApplicationAnalyticsQuery } from '../impl';

@QueryHandler(GetApplicationAnalyticsQuery)
export class GetApplicationAnalyticsHandler
  implements IQueryHandler<GetApplicationAnalyticsQuery, IApplicationAnalytics>
{
  private readonly logger = new Logger(GetApplicationAnalyticsHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute(): Promise<IApplicationAnalytics> {
    try {
      const repository = this.dataSource.getRepository(Application);

      const [byStatusRaw, total] = await Promise.all([
        repository
          .createQueryBuilder('application')
          .select('application.status', 'key')
          .addSelect('COUNT(*)', 'count')
          .groupBy('application.status')
          .getRawMany<IRawCount>(),
        repository.count()
      ]);

      const byStatus = toGroupedCounts(byStatusRaw);
      const accepted = byStatus[ApplicationStatus.ACCEPTED] ?? 0;
      const decided = accepted + (byStatus[ApplicationStatus.REJECTED] ?? 0);
      const acceptanceRate = decided > 0 ? accepted / decided : 0;

      return { total, byStatus, acceptanceRate };
    } catch (error) {
      this.logger.error(`Get application analytics failed: ${error instanceof Error ? error.message : String(error)}`);
      throw new BadRequestException('Statistiques introuvables');
    }
  }
}
