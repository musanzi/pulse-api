import { BadRequestException, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Quest } from '@/modules/quests/entities/quest.entity';
import { toGroupedCounts } from '../../helpers';
import { IQuestAnalytics, IRawCount } from '../../interfaces';
import { GetQuestAnalyticsQuery } from '../impl';

@QueryHandler(GetQuestAnalyticsQuery)
export class GetQuestAnalyticsHandler implements IQueryHandler<GetQuestAnalyticsQuery, IQuestAnalytics> {
  private readonly logger = new Logger(GetQuestAnalyticsHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute(): Promise<IQuestAnalytics> {
    try {
      const repository = this.dataSource.getRepository(Quest);

      const [byStatus, byDomain, total] = await Promise.all([
        repository
          .createQueryBuilder('quest')
          .select('quest.status', 'key')
          .addSelect('COUNT(*)', 'count')
          .groupBy('quest.status')
          .getRawMany<IRawCount>(),
        repository
          .createQueryBuilder('quest')
          .select('quest.domain', 'key')
          .addSelect('COUNT(*)', 'count')
          .groupBy('quest.domain')
          .getRawMany<IRawCount>(),
        repository.count()
      ]);

      return { total, byStatus: toGroupedCounts(byStatus), byDomain: toGroupedCounts(byDomain) };
    } catch (error) {
      this.logger.error(`Get quest analytics failed: ${error instanceof Error ? error.message : String(error)}`);
      throw new BadRequestException('Statistiques introuvables');
    }
  }
}
