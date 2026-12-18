import { Component, computed, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { FollowUpType, InterviewQuestion } from '../../../core/models/interview-question.model';
import { InterviewMode } from '../../../core/models/interview-result.model';
import { InterviewScript, SpeechSpeed } from '../../../core/models/interview-script.model';
import { LookupItem } from '../../../core/models/lookup-item.model';
import { INTRO_QUESTION, InterviewScriptService } from '../../../core/services/interview-script.service';
import { MasterLookupService } from '../../../core/services/master-lookup.service';
import { WriteQuestions } from '../../../shared/write-questions/write-questions.component';

@Component({
  selector: 'app-script-editor',
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzInputNumberModule, NzSelectModule, WriteQuestions],
  templateUrl: './script-editor.component.html',
  styleUrl: './script-editor.component.scss',
})
export class ScriptEditor {
  private readonly masterLookupService = inject(MasterLookupService);

  private readonly scriptService = inject(InterviewScriptService);

  readonly recorded = input.required<boolean>();
  readonly script = model.required<InterviewScript>();
  readonly jobId = input.required<string>();
  readonly mode = input.required<InterviewMode>();
  readonly skills = input.required<LookupItem[]>();

  protected readonly notice = computed(() => this.scriptService.notice(this.recorded()));
  protected readonly introQuestion = INTRO_QUESTION.text;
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
  protected readonly aiFollowUps = computed(() => this.script().questions.filter((question) => question.followUp === 'ai').length);
  protected readonly longestMinutes = computed(() =>
    Math.ceil(
      this.script().questions.reduce(
        (sum, question) => sum + question.answerSeconds * (question.followUp === 'none' ? 1 : 2), 0,
      ) / 60,
    ),
  );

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

  /** A skill HR removed but has not saved yet can still come back from the AI. */
  protected useQuestions(written: InterviewQuestion[]): void {
    const skillIds = new Set(this.skills().map((skill) => skill.value));
    this.changeQuestions(() => written.map((question) => ({ ...question, skillId: skillIds.has(question.skillId) ? question.skillId : this.skills()[0].value })));
  }

  private changeQuestions(update: (questions: InterviewQuestion[]) => InterviewQuestion[]): void {
    this.script.update((script) => ({ ...script, questions: update(script.questions) }));
  }
}
