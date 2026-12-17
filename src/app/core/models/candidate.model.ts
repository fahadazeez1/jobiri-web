import { CodingResult } from './coding-result.model';
import { FormAnswer } from './form-answer.model';
import { IntegrityFlag } from './integrity-flag.model';
import { InterviewResult } from './interview-result.model';
import { ResumeReport } from './resume-report.model';
import { StepInvite } from './step-invite.model';
import { TestAnswer } from './test-answer.model';
import { WorkHistory } from './work-history.model';

export type CandidateStage =
  | 'form-failed'
  | 'resume-failed'
  | 'test-invited'
  | 'assessment-failed'
  | 'coding-failed'
  | 'interview-invited'
  | 'interview-failed'
  | 'interview-passed'
  | 'shortlisted'
  | 'selected'
  | 'not-selected';

/** Still in the form or a test, or stopped there. */
export const TEST_STAGES: ReadonlySet<CandidateStage> = new Set(['form-failed', 'resume-failed', 'test-invited', 'assessment-failed', 'coding-failed']);

export interface Candidate {
  id: string;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  currentRole: string;
  experienceYears: number;
  noticePeriod: string;
  skills: string[];
  education: string;
  /** Where they found the job, such as LinkedIn or a referral. */
  source: string;
  /** Salaries are in lakh rupees a year. */
  currentCtc: number | null;
  expectedCtc: number | null;
  workHistory: WorkHistory[];
  appliedOn: string;
  formAnswers: FormAnswer[];
  /** Null until they take the test. */
  testScore: number | null;
  testAnswers: TestAnswer[];
  coding: CodingResult | null;
  /** Copying, pasting or leaving the tab before the interview. */
  testFlags: IntegrityFlag[];
  /** A percentage. */
  resumeMatch: number | null;
  /** Why they got that match. Missing when the job has no resume step. */
  resumeReport?: ResumeReport | null;
  stage: CandidateStage;
  movedByAdmin: boolean;
  /** The latest message with a link to the next step. Missing when nothing was held back. */
  nextInvite?: StepInvite | null;
  interview: InterviewResult | null;
}
