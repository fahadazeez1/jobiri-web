export type SendWhen = 'now' | 'after' | 'at';
export type SendUnit = 'minutes' | 'hours' | 'days';

/** What happens when someone reaches the pass mark of a step. */
export interface NextStepRule {
  /** Id of a later step, 'review' to stop and wait for HR, or null to follow the order of the flow. */
  goTo: string | null;
  when: SendWhen;
  /** For 'after': how many units. For 'at': how many days later. */
  amount: number;
  unit: SendUnit;
  /** For 'at': the time of day, as HH:mm. */
  time: string;
}

export const REVIEW = 'review';
export const DEFAULT_NEXT: NextStepRule = { goTo: null, when: 'now', amount: 1, unit: 'hours', time: '09:00' };
