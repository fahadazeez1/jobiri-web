import { StageCount } from '../models/stage-count.model';

/** A made-up example for the public home page. Real candidates must never appear there. */
export const LANDING_STAGES: StageCount[] = [
  { label: 'Applied', count: 100, percent: 100.0 },
  { label: 'Passed the tests', count: 20, percent: 20.0 },
  { label: 'Interviewed by AI', count: 20, percent: 20.0 },
  { label: 'Passed the interview', count: 6, percent: 6.0 },
  { label: 'Shortlisted', count: 2, percent: 2.0 },
];

export const LANDING_FINALISTS = [
  { name: 'Sneha Iyer', role: 'Senior Java Developer', summary: 'Gives specific examples from real work and explains the reasons behind each choice.', score: 8.8 },
  { name: 'Rahul Verma', role: 'Java Developer', summary: 'Gives specific examples from real work and explains the reasons behind each choice.', score: 8.4 },
];

export const LANDING_ANSWER = {
  question: 'Tell me about a Spring Boot service you built, and your part in it.',
  answer: 'I lead the payouts service at Finedge. It pays 3,000 merchants a day. I redesigned it so each payout has its own key, and a retry can never pay anyone twice.',
  note: 'Strong ownership and a precise technical reason.',
  score: 9,
};
