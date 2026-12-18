import { AssessmentQuestion } from './assessment-question.model';
import { CodingQuestion } from './coding-question.model';
import { FormQuestion } from './form-question.model';
import { InterviewQuestion } from './interview-question.model';
import { Invoice } from './invoice.model';
import { LookupItem } from './lookup-item.model';
import { Plan } from './plan.model';

export type LookupType =
  | 'department' | 'workMode' | 'employmentType' | 'experience' | 'skill' | 'language' | 'noticePeriod' | 'integrityCheck' | 'voice'
  | 'source' | 'city' | 'perk' | 'interviewer' | 'interviewRound' | 'meetingMode' | 'jobLevel';

export type Lookups = Record<LookupType, LookupItem[]>;

/** Lists and suggestions that rarely change. */
export interface AppContent {
  lookups: Lookups;
  plans: Plan[];
  invoices: Invoice[];
  messageTemplates: LookupItem[];
  codingLibrary: CodingQuestion[];
  suggestedFormQuestions: FormQuestion[];
  suggestedTestQuestions: AssessmentQuestion[];
  suggestedQuestions: InterviewQuestion[];
}
