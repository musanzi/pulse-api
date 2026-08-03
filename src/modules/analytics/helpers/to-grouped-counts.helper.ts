import { IGroupedCounts, IRawCount } from '../interfaces';

/** Turns raw GROUP BY rows ([{ key, count }]) into a { key: number } map. */
export function toGroupedCounts(rows: IRawCount[]): IGroupedCounts {
  return rows.reduce<IGroupedCounts>((acc, row) => {
    acc[row.key] = Number(row.count);
    return acc;
  }, {});
}
