import { IntegrityFlag } from './integrity-flag.model';

export interface ApplicationDraft {
  jobId: string;
  name: string;
  email: string;
  phone: string;
  candidateId: string | null;
  /** Counted again from zero in every step. */
  tabSwitches: number;
  /** Copying and pasting in the current step. */
  flags: IntegrityFlag[];
  /** Unsent code by question id, so a refresh does not lose it. */
  code: Record<string, string>;
  codingEndsAt: number | null;
}
