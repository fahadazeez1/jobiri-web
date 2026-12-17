export type FormQuestionType = 'short-text' | 'long-text' | 'number' | 'date' | 'yes-no' | 'single-choice' | 'multi-choice';

export interface FormQuestion {
  id: string;
  label: string;
  type: FormQuestionType;
  /** Used by the choice types only. */
  options: string[];
  required: boolean;
  /** People who give any other answer do not go to the next step. Null means every answer is fine. */
  mustAnswer: string | null;
}
