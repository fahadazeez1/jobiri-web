/** How one resume compares with what HR asked for. It keeps the evidence, so a person can check the score. */
export interface ResumeReport {
  text: string;
  /** Out of 10. */
  score: number;
  mainFound: string[];
  mainMissing: string[];
  goodFound: string[];
  goodMissing: string[];
  /** The most years written in the resume, or null when it mentions none. */
  years: number | null;
  minYears: number;
}
