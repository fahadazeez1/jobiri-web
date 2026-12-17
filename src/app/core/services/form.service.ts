import { Injectable } from '@angular/core';
import { FormAnswer } from '../models/form-answer.model';
import { FormQuestion } from '../models/form-question.model';
import { FormValue, FormValues } from '../models/form-value.model';

const NO_ANSWER = 'Not answered';
export const YES_NO = ['Yes', 'No'];

/** Turns what a candidate filled in into answers HR can read. */
@Injectable({ providedIn: 'root' })
export class FormService {
  choices(question: FormQuestion): string[] {
    return question.type === 'yes-no' ? YES_NO : question.options;
  }

  isMissing(question: FormQuestion, value: FormValue | undefined): boolean {
    return question.required && !this.toText(value);
  }

  toAnswers(questions: FormQuestion[], values: FormValues): FormAnswer[] {
    return questions.map(({ id, label, mustAnswer }) => {
      const answer = this.toText(values[id]);
      return { question: label, answer: answer || NO_ANSWER, mustAnswer, accepted: mustAnswer === null || answer === mustAnswer };
    });
  }

  /** Demo shortcut. Pass false to miss every must-have answer. */
  sampleValues(questions: FormQuestion[], qualify: boolean): FormValues {
    return Object.fromEntries(questions.map((question) => [question.id, this.sampleValue(question, qualify)]));
  }

  private sampleValue(question: FormQuestion, qualify: boolean): FormValue {
    const choices = this.choices(question);
    switch (question.type) {
      case 'yes-no':
      case 'single-choice': {
        const wanted = question.mustAnswer ?? choices[0];
        return qualify || question.mustAnswer === null ? wanted : (choices.find((choice) => choice !== wanted) ?? null);
      }
      case 'multi-choice': return choices.slice(0, 2);
      case 'number': return 3;
      case 'date': return new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
      case 'long-text': return 'I like building things people use every day, and this team works close to its customers.';
      case 'short-text': return 'https://example.com/my-work';
    }
  }

  private toText(value: FormValue | undefined): string {
    return Array.isArray(value) ? value.join(', ') : String(value ?? '').trim();
  }
}
