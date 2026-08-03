import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { Application } from '@/modules/applications/entities/application.entity';
import { ApplicationStatus } from '@/modules/applications/enums';
import { OrganisationMember } from '@/modules/organisations/entities/organisation-member.entity';
import { Organisation } from '@/modules/organisations/entities/organisation.entity';
import { Quest } from '@/modules/quests/entities/quest.entity';
import { toGroupedCounts } from '../../helpers';
import { IGroupedCounts, IOrganisationAnalytics, IRawCount } from '../../interfaces';
import { GetOrganisationAnalyticsQuery } from '../impl';

@QueryHandler(GetOrganisationAnalyticsQuery)
export class GetOrganisationAnalyticsHandler
  implements IQueryHandler<GetOrganisationAnalyticsQuery, IOrganisationAnalytics>
{
  private readonly logger = new Logger(GetOrganisationAnalyticsHandler.name);

  constructor(private readonly dataSource: DataSource) {}

  async execute(query: GetOrganisationAnalyticsQuery): Promise<IOrganisationAnalytics> {
    const { organisationId } = query;

    try {
      const organisation = await this.dataSource
        .getRepository(Organisation)
        .findOne({ where: { id: organisationId } });

      if (!organisation) {
        throw new NotFoundException('Organisation introuvable');
      }

      const questRepository = this.dataSource.getRepository(Quest);
      const quests = await questRepository.find({ where: { organisationId }, select: { id: true } });
      const questIds = quests.map((quest) => quest.id);

      const questByStatusRaw = await questRepository
        .createQueryBuilder('quest')
        .select('quest.status', 'key')
        .addSelect('COUNT(*)', 'count')
        .where('quest.organisationId = :organisationId', { organisationId })
        .groupBy('quest.status')
        .getRawMany<IRawCount>();

      let applicationsByStatus: IGroupedCounts = {};

      if (questIds.length > 0) {
        const applicationByStatusRaw = await this.dataSource
          .getRepository(Application)
          .createQueryBuilder('application')
          .select('application.status', 'key')
          .addSelect('COUNT(*)', 'count')
          .where('application.questId IN (:...questIds)', { questIds })
          .groupBy('application.status')
          .getRawMany<IRawCount>();
        applicationsByStatus = toGroupedCounts(applicationByStatusRaw);
      }

      const applicationsTotal = Object.values(applicationsByStatus).reduce((sum, value) => sum + value, 0);
      const members = await this.dataSource
        .getRepository(OrganisationMember)
        .count({ where: { organisationId } });

      return {
        organisationId,
        quests: { total: quests.length, byStatus: toGroupedCounts(questByStatusRaw) },
        applications: {
          total: applicationsTotal,
          byStatus: applicationsByStatus,
          accepted: applicationsByStatus[ApplicationStatus.ACCEPTED] ?? 0
        },
        members
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;

      this.logger.error(
        `Get organisation analytics failed id="${organisationId}": ${error instanceof Error ? error.message : String(error)}`
      );
      throw new BadRequestException('Statistiques introuvables');
    }
  }
}
