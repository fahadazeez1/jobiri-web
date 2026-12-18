/** What the browser needs to join the LiveKit room. */
export interface InterviewAccess {
  interviewId: string;
  url: string;
  token: string;
}

export type InterviewStatus = 'waiting' | 'live' | 'scoring' | 'completed' | 'interrupted' | 'failed';
