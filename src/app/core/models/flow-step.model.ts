import { NextStepRule } from './next-step-rule.model';

export type FlowStepType = 'form' | 'resume-match' | 'assessment' | 'ai-interview' | 'coding-test' | 'human-interview';

export interface FlowStep {
  id: string;
  type: FlowStepType;
  name: string;
  description: string;
  passMark: number;
  /** Left out until HR changes it. Then the next step in the list opens right away. */
  next?: NextStepRule;
}
