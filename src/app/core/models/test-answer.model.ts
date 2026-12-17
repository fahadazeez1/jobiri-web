export interface TestAnswer {
  question: string;
  chosen: string | null;
  correct: string;
  marks: number;
  isCorrect: boolean;
}
