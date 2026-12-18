import { CallSettings } from './call-settings.model';
import { InterviewMode } from './interview-result.model';
import { InterviewScript } from './interview-script.model';
import { InterviewSkill } from './interview-skill.model';

export interface InterviewSetup {
  jobId: string;
  modes: InterviewMode[];
  scripts: Record<InterviewMode, InterviewScript>;
  calling: CallSettings;
  skills: InterviewSkill[];
  neverAsk: string;
  instructions: string;
  integrityChecks: string[];
  /** Missing means on. */
  recordVideo?: boolean;
  /** Missing means off. */
  recordScreen?: boolean;
}
