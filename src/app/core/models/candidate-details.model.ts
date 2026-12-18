import { Candidate } from './candidate.model';

export type CandidateDetails = Pick<
  Candidate, 'city' | 'currentRole' | 'experienceYears' | 'noticePeriod' | 'expectedCtc' | 'skills' | 'phone'
>;
