export type MeetingMode = 'Video call' | 'Phone call' | 'In person';
export type MeetingStatus = 'upcoming' | 'done' | 'cancelled';

/** An interview with a person from the team, after the AI interview. */
export interface ScheduledInterview {
  id: string;
  candidateId: string;
  date: string;
  time: string;
  minutes: number;
  round: string;
  interviewer: string;
  mode: MeetingMode;
  status: MeetingStatus;
}
