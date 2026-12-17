import { Component, computed, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ConstantExtension } from '../../../core/constants/constant-extension';
import { SUGGESTED_QUESTIONS } from '../../../core/data/mock-interviews';
import { FollowUpType, InterviewQuestion } from '../../../core/models/interview-question.model';
import { InterviewMode } from '../../../core/models/interview-result.model';
import { InterviewScript, SpeechSpeed } from '../../../core/models/interview-script.model';
import { LookupItem } from '../../../core/models/lookup-item.model';
import { InterviewScriptService } from '../../../core/services/interview-script.service';
import { MasterLookupService } from '../../../core/services/master-lookup.service';
import { DotLoader } from '../../../shared/dot-loader/dot-loader.component';

@Component({
  selector: 'app-script-editor',
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzInputNumberModule, NzSelectModule, DotLoader],
  templateUrl: './script-editor.component.html',
  styleUrl: './script-editor.component.scss',
})
export class ScriptEditor {
  private readonly masterLookupService = inject(MasterLookupService);

  readonly script = model.required<InterviewScript>();
  readonly mode = input.required<InterviewMode>();
  readonly skills = input.required<LookupItem[]>();

  protected readonly notice = inject(InterviewScriptService).notice;
  protected readonly languages = this.masterLookupService.getLookup('language');
  protected readonly voices = this.masterLookupService.getLookup('voice');
  protected readonly speeds: { label: string; value: SpeechSpeed }[] = [
    { label: 'Slow', value: 'slow' },
    { label: 'Normal', value: 'normal' },
    { label: 'Fast', value: 'fast' },
  ];
  protected readonly followUps: { label: string; value: FollowUpType }[] = [
    { label: 'No follow-up', value: 'none' },
    { label: 'Ask my follow-up', value: 'mine' },
    { label: 'Let the AI write one', value: 'ai' },
  ];
  protected readonly answerTimes: { label: string; value: number }[] = [
    { label: '30 seconds', value: 30 },
    { label: '1 minute', value: 60 },
    { label: '2 minutes', value: 120 },
    { label: '3 minutes', value: 180 },
    { label: '5 minutes', value: 300 },
  ];
  protected readonly suggesting = signal(false);

  protected readonly aiFollowUps = computed(() => this.script().questions.filter((question) => question.followUp === 'ai').length);
  protected readonly longestMinutes = computed(() =>
    Math.ceil(
      this.script().questions.reduce(
        (sum, question) => sum + question.answerSeconds * (question.followUp === 'none' ? 1 : 2), 0,
      ) / 60,
    ),
  );
  protected readonly hasSuggestions = computed(() => {
    const used = new Set(this.script().questions.map((question) => question.id));
    return SUGGESTED_QUESTIONS.some((question) => !used.has(question.id));
  });

  protected change(changes: Partial<InterviewScript>): void {
    this.script.update((script) => ({ ...script, ...changes }));
  }

  protected editQuestion(id: string, changes: Partial<InterviewQuestion>): void {
    this.changeQuestions((questions) =>
      questions.map((question) => (question.id === id ? { ...question, ...changes } : question)),
    );
  }

  protected removeQuestion(id: string): void {
    this.changeQuestions((questions) => questions.filter((question) => question.id !== id));
  }

  protected moveQuestion(index: number, step: number): void {
    this.changeQuestions((questions) => {
      const next = [...questions];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }

  protected addQuestion(): void {
    const question: InterviewQuestion = {
      id: `q-${Date.now()}`, text: '', skillId: this.skills()[0].value, expected: '', followUp: 'none', followUpText: '', answerSeconds: 120,
    };
    this.changeQuestions((questions) => [...questions, question]);
  }

  protected onlyMyWords(): void {
    this.changeQuestions((questions) =>
      questions.map((question) => (question.followUp === 'ai' ? { ...question, followUp: 'none' } : question)),
    );
  }

  protected suggest(): void {
    this.suggesting.set(true);
    setTimeout(() => {
      const skillIds = new Set(this.skills().map((skill) => skill.value));
      this.changeQuestions((questions) => {
        const used = new Set(questions.map((question) => question.id));
        const added = SUGGESTED_QUESTIONS.filter((question) => !used.has(question.id)).map((question) => ({
          ...question,
          skillId: skillIds.has(question.skillId) ? question.skillId : this.skills()[0].value,
        }));
        return [...questions, ...added];
      });
      this.suggesting.set(false);
    }, ConstantExtension.MOCK_DELAY_MS);
  }

  private changeQuestions(update: (questions: InterviewQuestion[]) => InterviewQuestion[]): void {
    this.script.update((script) => ({ ...script, questions: update(script.questions) }));
  }
}
