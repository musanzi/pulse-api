import { BadRequestException, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import { Match } from '@/modules/intelligence/entities/match.entity';
import { Recommendation } from '@/modules/intelligence/entities/recommendation.entity';
import { Organisation } from '@/modules/organisations/entities/organisation.entity';
import { Quest } from '@/modules/quests/entities/quest.entity';
import { QuestStatus } from '@/modules/quests/enums';
import { TalentProfile } from '@/modules/talent-profile/entities/talent-profile.entity';
import { User } from '@/modules/users/entities/user.entity';
import { IOverviewAnalytics } from '../../interfaces';
import { GetOverviewQuery } from '../impl';

@QueryHandler(GetOverviewQuery)
export class GetOverviewHandler implements IQueryHandler<GetOverviewQuery, IOverviewAnalytics> {
  private readonly logger = new Logger(GetOverviewHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute(): Promise<IOverviewAnalytics> {
    try {
      const [users, talents, quests, openQuests, applications, organisations, recommendations, matches] =
        await Promise.all([
          this.dataSource.getRepository(User).count(),
          this.dataSource.getRepository(TalentProfile).count(),
          this.dataSource.getRepository(Quest).count(),
          this.dataSource.getRepository(Quest).count({ where: { status: QuestStatus.OPEN } }),
          this.dataSource.getRepository(Application).count(),
          this.dataSource.getRepository(Organisation).count(),
          this.dataSource.getRepository(Recommendation).count(),
          this.dataSource.getRepository(Match).count()
        ]);

      return { users, talents, quests, openQuests, applications, organisations, recommendations, matches };
    } catch (error) {
      this.logger.error(`Get overview analytics failed: ${error instanceof Error ? error.message : String(error)}`);
      throw new BadRequestException('Statistiques introuvables');
    }
  }
}
