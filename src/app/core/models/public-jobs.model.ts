import { Job } from './job.model';
import { JobSetup } from './job-setup.model';

/** What a candidate's browser may see. Applicants are counts by job id. */
export interface PublicJobs {
  jobs: Job[];
  setups: JobSetup[];
  applicants: Record<string, number>;
}
