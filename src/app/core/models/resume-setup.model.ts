/** What HR wants to see in a resume. */
export interface ResumeSetup {
  jobId: string;
  mainSkills: string[];
  /** Nice to have. These count for less. */
  goodSkills: string[];
  minYears: number;
}
