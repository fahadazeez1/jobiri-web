import { FlagMoment } from './flag-moment.model';

export interface IntegrityFlag {
  time: string;
  label: string;
  detail: string;
  /** Missing in older reports. */
  moments?: FlagMoment[] | null;
}
