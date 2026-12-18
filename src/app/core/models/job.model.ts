import { FlowStep } from './flow-step.model';

export type JobStatus = 'live' | 'draft' | 'closed';

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  workMode: string;
  employmentType: string;
  experience: string;
  salary: string;
  status: JobStatus;
  postedOn: string | null;
  closesOn: string | null;
  openings: number;
  hiringManager: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  perks: string[];
  skills: string[];
  steps: FlowStep[];
  shortlistSize: number;
  /** Suggest the best people after this many AI interviews. Empty until HR answers. */
  suggestAfter?: number | null;
  suggestedAt?: string | null;
}
