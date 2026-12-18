export type ScriptLineKind = 'greeting' | 'notice' | 'intro' | 'question' | 'follow-up' | 'ai-follow-up' | 'closing';

export interface ScriptLine {
  kind: ScriptLineKind;
  text: string;
  /** Set on questions and follow-ups, where the AI waits for an answer. */
  answerSeconds: number | null;
}
