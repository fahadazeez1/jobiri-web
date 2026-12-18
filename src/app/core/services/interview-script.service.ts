import { Injectable } from '@angular/core';
import { ConstantExtension } from '../constants/constant-extension';
import { SAMPLE_AI_FOLLOW_UP } from '../data/mock-interviews';
import { InterviewQuestion } from '../models/interview-question.model';
import { InterviewScript } from '../models/interview-script.model';
import { ScriptLine } from '../models/script-line.model';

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
