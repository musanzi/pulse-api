import { BadRequestException, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Match } from '@/modules/intelligence/entities/match.entity';
import { RecommendationFeedback } from '@/modules/intelligence/entities/recommendation-feedback.entity';
import { Recommendation } from '@/modules/intelligence/entities/recommendation.entity';
import { toGroupedCounts } from '../../helpers';
import { IEngagementAnalytics, IRawCount } from '../../interfaces';
import { GetEngagementAnalyticsQuery } from '../impl';

@QueryHandler(GetEngagementAnalyticsQuery)
export class GetEngagementAnalyticsHandler
  implements IQueryHandler<GetEngagementAnalyticsQuery, IEngagementAnalytics>
{
  private readonly logger = new Logger(GetEngagementAnalyticsHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute(): Promise<IEngagementAnalytics> {
    try {
      const recommendationRepository = this.dataSource.getRepository(Recommendation);
      const feedbackRepository = this.dataSource.getRepository(RecommendationFeedback);

      const [recommendations, recommendationsByStatus, feedbackByType, matches] = await Promise.all([
        recommendationRepository.count(),
        recommendationRepository
          .createQueryBuilder('recommendation')
          .select('recommendation.status', 'key')
          .addSelect('COUNT(*)', 'count')
          .groupBy('recommendation.status')
          .getRawMany<IRawCount>(),
        feedbackRepository
          .createQueryBuilder('feedback')
          .select('feedback.feedbackType', 'key')
          .addSelect('COUNT(*)', 'count')
          .groupBy('feedback.feedbackType')
          .getRawMany<IRawCount>(),
        this.dataSource.getRepository(Match).count()
      ]);

      return {
        recommendations,
        recommendationsByStatus: toGroupedCounts(recommendationsByStatus),
        feedbackByType: toGroupedCounts(feedbackByType),
        matches
      };
    } catch (error) {
      this.logger.error(`Get engagement analytics failed: ${error instanceof Error ? error.message : String(error)}`);
      throw new BadRequestException('Statistiques introuvables');
    }
  }
}
