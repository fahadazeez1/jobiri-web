import { IntegrityFlag } from './integrity-flag.model';
import { InterviewAnswer } from './interview-answer.model';
import { SkillRating } from './skill-rating.model';

export type InterviewMode = 'video' | 'phone';
export type IntegrityRisk = 'low' | 'medium' | 'high';

export interface InterviewResult {
  mode: InterviewMode;
  durationSeconds: number;
  overall: number;
  ratings: SkillRating[];
  answers: InterviewAnswer[];
  risk: IntegrityRisk;
  flags: IntegrityFlag[];
  /** Checks HR turned on that never started. Missing on older interviews. */
  checksNotRun?: string[];
  /** Null or missing when nothing was recorded. */
  recordingId?: string | null;
  screenRecordingId?: string | null;
  summary: string;
}
