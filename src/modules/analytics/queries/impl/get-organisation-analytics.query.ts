import { Query } from '@nestjs/cqrs';
import { IOrganisationAnalytics } from '../../interfaces';

export class GetOrganisationAnalyticsQuery extends Query<IOrganisationAnalytics> {
  constructor(public readonly organisationId: string) {
    super();
  }
}
