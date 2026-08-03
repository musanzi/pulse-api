import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { mockDependency } from '@/shared/helpers';
import { Application } from '@/modules/applications/entities/application.entity';
import { OrganisationMember } from '@/modules/organisations/entities/organisation-member.entity';
import { Organisation } from '@/modules/organisations/entities/organisation.entity';
import { Quest } from '@/modules/quests/entities/quest.entity';
import { GetOrganisationAnalyticsQuery } from '../impl';
import { GetOrganisationAnalyticsHandler } from '../handlers/get-organisation-analytics.handler';

const makeQb = () => ({
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  getRawMany: jest.fn()
});

describe('GetOrganisationAnalyticsHandler', () => {
  let orgRepo: { findOne: jest.Mock };
  let questRepo: { find: jest.Mock; createQueryBuilder: jest.Mock };
  let appRepo: { createQueryBuilder: jest.Mock };
  let memberRepo: { count: jest.Mock };
  let questQb: ReturnType<typeof makeQb>;
  let appQb: ReturnType<typeof makeQb>;
  let dataSource: jest.Mocked<Pick<DataSource, 'getRepository'>>;
  let handler: GetOrganisationAnalyticsHandler;
  let loggerErrorSpy: jest.SpyInstance;

  const organisationId = 'org-id';

  beforeEach(() => {
    questQb = makeQb();
    appQb = makeQb();
    orgRepo = { findOne: jest.fn() };
    questRepo = { find: jest.fn(), createQueryBuilder: jest.fn().mockReturnValue(questQb) };
    appRepo = { createQueryBuilder: jest.fn().mockReturnValue(appQb) };
    memberRepo = { count: jest.fn() };
    dataSource = {
      getRepository: jest.fn((entity) => {
        if (entity === Organisation) return orgRepo;
        if (entity === Quest) return questRepo;
        if (entity === Application) return appRepo;
        if (entity === OrganisationMember) return memberRepo;
        return undefined;
      }) as unknown as DataSource['getRepository']
    };
    handler = new GetOrganisationAnalyticsHandler(mockDependency<DataSource>(dataSource));
    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    loggerErrorSpy.mockRestore();
  });

  it('aggregates quests, applications and members for the organisation', async () => {
    orgRepo.findOne.mockResolvedValueOnce({ id: organisationId } as Organisation);
    questRepo.find.mockResolvedValueOnce([{ id: 'q1' }, { id: 'q2' }] as Quest[]);
    questQb.getRawMany.mockResolvedValueOnce([{ key: 'OPEN', count: '2' }]);
    appQb.getRawMany.mockResolvedValueOnce([
      { key: 'ACCEPTED', count: '3' },
      { key: 'PENDING', count: '5' }
    ]);
    memberRepo.count.mockResolvedValueOnce(4);

    const result = await handler.execute(new GetOrganisationAnalyticsQuery(organisationId));

    expect(result).toEqual({
      organisationId,
      quests: { total: 2, byStatus: { OPEN: 2 } },
      applications: { total: 8, byStatus: { ACCEPTED: 3, PENDING: 5 }, accepted: 3 },
      members: 4
    });
  });

  it('skips the application query when the organisation has no quests', async () => {
    orgRepo.findOne.mockResolvedValueOnce({ id: organisationId } as Organisation);
    questRepo.find.mockResolvedValueOnce([] as Quest[]);
    questQb.getRawMany.mockResolvedValueOnce([]);
    memberRepo.count.mockResolvedValueOnce(1);

    const result = await handler.execute(new GetOrganisationAnalyticsQuery(organisationId));

    expect(appRepo.createQueryBuilder).not.toHaveBeenCalled();
    expect(result.applications).toEqual({ total: 0, byStatus: {}, accepted: 0 });
  });

  it('throws NotFoundException when the organisation does not exist', async () => {
    orgRepo.findOne.mockResolvedValueOnce(null);

    const promise = handler.execute(new GetOrganisationAnalyticsQuery(organisationId));

    await expect(promise).rejects.toThrow(NotFoundException);
    await expect(promise).rejects.toThrow('Organisation introuvable');
  });

  it('throws BadRequestException when an aggregation fails', async () => {
    orgRepo.findOne.mockResolvedValueOnce({ id: organisationId } as Organisation);
    questRepo.find.mockRejectedValueOnce(new Error('database unavailable'));

    const promise = handler.execute(new GetOrganisationAnalyticsQuery(organisationId));

    await expect(promise).rejects.toThrow(BadRequestException);
    await expect(promise).rejects.toThrow('Statistiques introuvables');
  });
});
