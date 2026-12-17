import { InterviewQuestion } from './interview-question.model';

export type SpeechSpeed = 'slow' | 'normal' | 'fast';

/** Everything the AI says in one kind of interview. Video and phone each have their own. */
export interface InterviewScript {
  language: string;
  voice: string;
  speed: SpeechSpeed;
  durationMinutes: number;
  greeting: string;
  questions: InterviewQuestion[];
  closing: string;
  silenceSeconds: number;
  silenceReply: string;
  timeUpReply: string;
  candidateQuestionReply: string;
}
