export type ActivityTone = 'pass' | 'review' | 'reject' | 'neutral';

export interface Activity {
  id: string;
  icon: string;
  tone: ActivityTone;
  text: string;
  at: string;
  candidateId: string | null;
}
