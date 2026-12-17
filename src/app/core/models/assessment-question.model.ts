export interface AssessmentQuestion {
  id: string;
  text: string;
  options: string[];
  /** Position of the correct option, or null until HR marks one. */
  answerIndex: number | null;
  marks: number;
}
