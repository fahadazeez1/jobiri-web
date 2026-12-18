import { AssessmentSetup } from './assessment-setup.model';
import { CodingSetup } from './coding-setup.model';
import { FormSetup } from './form-setup.model';
import { InterviewSetup } from './interview-setup.model';
import { ResumeSetup } from './resume-setup.model';

/** What HR wrote for each kind of step. */
export interface SetupContents {
  interview: InterviewSetup;
  assessment: AssessmentSetup;
  form: FormSetup;
  coding: CodingSetup;
  resume: ResumeSetup;
}

export type SetupType = keyof SetupContents;

export type JobSetup = { [Type in SetupType]: { jobId: string; type: Type; content: SetupContents[Type] } }[SetupType];
