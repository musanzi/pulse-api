import { IPagination } from '@/shared/interfaces';

/** A grouped count, e.g. { OPEN: 12, DRAFT: 3 }. */
export type IGroupedCounts = Record<string, number>;

/** Shape returned by a GROUP BY ... COUNT(*) raw query. */
export interface IRawCount {
  key: string;
  count: string;
}

/** Headline figures for the admin dashboard. */
export interface IOverviewAnalytics {
  users: number;
  talents: number;
  quests: number;
  openQuests: number;
  applications: number;
  organisations: number;
  recommendations: number;
  matches: number;
}

export interface IQuestAnalytics {
  total: number;
  byStatus: IGroupedCounts;
  byDomain: IGroupedCounts;
}

export interface IApplicationAnalytics {
  total: number;
  byStatus: IGroupedCounts;
  // accepted / (accepted + rejected); 0 when nothing has been decided yet.
  acceptanceRate: number;
}

export interface IEngagementAnalytics {
  recommendations: number;
  recommendationsByStatus: IGroupedCounts;
  feedbackByType: IGroupedCounts;
  matches: number;
}

/** One point on a growth chart, e.g. { period: '2026-01-05', count: 12 }. */
export interface ITimeseriesPoint {
  period: string;
  count: number;
}

/** A single organisation's slice of the platform. */
export interface IOrganisationAnalytics {
  organisationId: string;
  quests: { total: number; byStatus: IGroupedCounts };
  applications: { total: number; byStatus: IGroupedCounts; accepted: number };
  members: number;
}

export interface IFilterAuditLog extends IPagination {
  userId?: string;
}
