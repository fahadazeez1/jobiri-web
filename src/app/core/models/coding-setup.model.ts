import { CodingQuestion } from './coding-question.model';

export interface CodingSetup {
  jobId: string;
  minutes: number;
  /** Pasting is always recorded. This also stops it. */
  blockPaste: boolean;
  questions: CodingQuestion[];
}
