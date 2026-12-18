import { InterviewStatus } from './interview-access.model';

/** The latest AI phone call to a candidate. */
export interface PhoneCall {
  interviewId: string;
  status: InterviewStatus;
  /** Why there is no result, such as "The line was busy". */
  problem: string | null;
  createdAt: string;
  /** Set when the AI will call again by itself. */
  retryAt: string | null;
}
