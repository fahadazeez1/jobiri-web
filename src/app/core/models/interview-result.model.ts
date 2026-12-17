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
  summary: string;
}
