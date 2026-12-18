/** When a flag was raised, in seconds since the interview started. */
export interface FlagMoment {
  at: number;
  /** What the second voice said. */
  text: string | null;
}
