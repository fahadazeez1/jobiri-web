import { Injectable } from '@angular/core';
import { ConstantExtension } from '../constants/constant-extension';
import { SAMPLE_AI_FOLLOW_UP } from '../data/mock-interviews';
import { InterviewQuestion } from '../models/interview-question.model';
import { InterviewScript } from '../models/interview-script.model';
import { ScriptLine } from '../models/script-line.model';

/** Always the first question, before HR's. jobiri-agent has the same words in INTRO_QUESTION. */
export const INTRO_QUESTION: InterviewQuestion = {
  id: 'intro',
  text: 'First, please introduce yourself. Tell me about your studies, your work so far, and what you are good at.',
  skillId: 'introduction',
  expected: 'Their name, their studies or work so far, their main skills, and what kind of work they want.',
  followUp: 'none',
  followUpText: '',
  answerSeconds: 90,
};

@Injectable({ providedIn: 'root' })
export class InterviewScriptService {
  /** Always spoken after the greeting. jobiri-agent has the same sentences. */
  notice(recorded: boolean): string {
    return `Before we start: I am an AI interviewer. ${recorded ? 'This interview is recorded. ' : ''}I write down and score your answers for the hiring team.`;
  }

  /** Every line the AI says, in order. The preview and the live interview both use this. */
  buildLines(script: InterviewScript, candidateName: string, jobTitle: string, recorded: boolean): ScriptLine[] {
    const fill = (text: string): string => this.fillNames(text, candidateName, jobTitle);
    return [
      { kind: 'greeting', text: fill(script.greeting), answerSeconds: null },
      { kind: 'notice', text: this.notice(recorded), answerSeconds: null },
      { kind: 'intro', text: INTRO_QUESTION.text, answerSeconds: INTRO_QUESTION.answerSeconds },
      ...script.questions.flatMap((question) => this.questionLines(question, fill)),
      { kind: 'closing', text: fill(script.closing), answerSeconds: null },
    ];
  }

  fillNames(text: string, candidateName: string, jobTitle: string): string {
    return text
      .replaceAll('{name}', candidateName.split(' ')[0])
      .replaceAll('{job}', jobTitle)
      .replaceAll('{company}', ConstantExtension.ORGANISATION);
  }

  private questionLines(question: InterviewQuestion, fill: (text: string) => string): ScriptLine[] {
    const { answerSeconds, followUp } = question;
    const lines: ScriptLine[] = [{ kind: 'question', text: fill(question.text), answerSeconds }];
    if (followUp === 'mine') {
      lines.push({ kind: 'follow-up', text: fill(question.followUpText), answerSeconds });
    }
    if (followUp === 'ai') {
      lines.push({ kind: 'ai-follow-up', text: SAMPLE_AI_FOLLOW_UP, answerSeconds });
    }
    return lines;
  }
}
