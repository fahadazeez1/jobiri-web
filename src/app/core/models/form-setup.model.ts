import { FormQuestion } from './form-question.model';

export interface FormSetup {
  jobId: string;
  questions: FormQuestion[];
}
