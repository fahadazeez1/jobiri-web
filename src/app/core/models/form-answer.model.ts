export interface FormAnswer {
  question: string;
  answer: string;
  mustAnswer: string | null;
  /** False when a must-have answer does not match. */
  accepted: boolean;
}
