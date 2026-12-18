import { InterviewStatus } from './interview-access.model';

/** One AI phone call to a candidate. */
export interface PhoneCall {
  interviewId: string;
  status: InterviewStatus;
  /** Why there is no result, such as "The line was busy". */
  problem: string | null;
  createdAt: string;
  /** Set when the AI will call again by itself. */
  retryAt: string | null;
  /** Null when nobody picked up. */
  talkSeconds: number | null;
  /** The last thing the candidate said. */
  lastWords: string | null;
  /** Nobody was rung, because it was outside the calling hours. */
  notCalled: boolean;
}
