/** none: move on. mine: ask HR's own follow-up, word for word. ai: let the AI write one from the answer. */
export type FollowUpType = 'none' | 'mine' | 'ai';

export interface InterviewQuestion {
  id: string;
  text: string;
  skillId: string;
  /** What a good answer includes. The AI scores against this. */
  expected: string;
  followUp: FollowUpType;
  followUpText: string;
  answerSeconds: number;
}
