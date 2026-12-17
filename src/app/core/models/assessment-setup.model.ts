import { AssessmentQuestion } from './assessment-question.model';

export interface AssessmentSetup {
  jobId: string;
  minutes: number;
  questions: AssessmentQuestion[];
}
