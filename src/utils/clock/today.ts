import { toIsoDate } from '@/domain/dates';

/** Today's local date as YYYY-MM-DD: the app's clock, passed to services as a dependency. */
export function getTodayDate(): string {
  return toIsoDate(new Date());
}
