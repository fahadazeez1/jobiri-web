import { ResumeSetup } from '../models/resume-setup.model';

/** Jobs not listed here start from their own skills and experience. */
export const RESUME_SETUPS: Record<string, ResumeSetup> = {
  'frontend-engineer': {
    jobId: 'frontend-engineer', mainSkills: ['Angular', 'TypeScript', 'RxJS', 'HTML & CSS'], goodSkills: ['REST APIs'], minYears: 2,
  },
};
