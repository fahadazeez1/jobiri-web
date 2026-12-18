import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { FormQuestion, FormQuestionType } from '../../core/models/form-question.model';
import { FormSetup } from '../../core/models/form-setup.model';
import { FormValues } from '../../core/models/form-value.model';
import { FormService } from '../../core/services/form.service';
import { ContentService } from '../../core/services/content.service';
import { JobService } from '../../core/services/job.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { FormFields } from '../../shared/form-fields/form-fields.component';
import { WriteQuestions } from '../../shared/write-questions/write-questions.component';

const CHOICE_TYPES: ReadonlySet<FormQuestionType> = new Set(['single-choice', 'multi-choice']);
/** Only these have an answer that can be checked exactly. */
const MUST_TYPES: ReadonlySet<FormQuestionType> = new Set(['yes-no', 'single-choice']);

@Component({
  selector: 'app-form-setup',
  imports: [FormsModule, RouterLink, NzButtonModule, NzCheckboxModule, NzIconModule, NzInputModule, NzSelectModule, DotLoader, FormFields, WriteQuestions],
  templateUrl: './form-setup.component.html',
  styleUrl: './form-setup.component.scss',
})
export class FormSetupPage {
  private readonly contentService = inject(ContentService);
  private readonly jobService = inject(JobService);
  private readonly formService = inject(FormService);
  private readonly message = inject(NzMessageService);
  private readonly router = inject(Router);

  readonly jobId = input.required<string>();

  protected readonly maxOptions = ConstantExtension.MAX_OPTIONS;
  protected readonly types: { label: string; value: FormQuestionType; icon: string }[] = [
    { label: 'Short answer', value: 'short-text', icon: 'edit' },
    { label: 'Long answer', value: 'long-text', icon: 'align-left' },
    { label: 'Yes or no', value: 'yes-no', icon: 'check-circle' },
    { label: 'Choose one', value: 'single-choice', icon: 'down-circle' },
    { label: 'Choose many', value: 'multi-choice', icon: 'check-square' },
    { label: 'Number', value: 'number', icon: 'number' },
    { label: 'Date', value: 'date', icon: 'calendar' },
  ];

  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly setup = linkedSignal<FormSetup>(() => this.jobService.getFormSetup(this.jobId()));
  protected readonly preview = signal<FormValues>({});
  protected readonly saving = signal(false);

  protected readonly rows = computed(() =>
    this.setup().questions.map((question) => ({
      question,
      hasOptions: CHOICE_TYPES.has(question.type),
      problem: this.jobService.formProblem(question),
      mustOptions: MUST_TYPES.has(question.type)
        ? [{ label: 'Any answer is fine', value: null }, ...this.formService.choices(question).filter(Boolean).map((choice) => ({ label: `Must be "${choice}"`, value: choice }))]
        : [],
    })),
  );
  protected readonly suggestions = computed(() => {
    const used = new Set(this.setup().questions.map((question) => question.label));
    return this.contentService.content().suggestedFormQuestions.filter((question) => !used.has(question.label));
  });

  protected add(type: FormQuestionType): void {
    const options = CHOICE_TYPES.has(type) ? ['', ''] : [];
    this.setQuestions([...this.setup().questions, { id: `f-${Date.now()}`, label: '', type, options, required: true, mustAnswer: null }]);
  }

  protected addSuggestion(question: FormQuestion): void {
    this.setQuestions([...this.setup().questions, question]);
  }

  protected remove(id: string): void {
    this.setQuestions(this.setup().questions.filter((question) => question.id !== id));
  }

  protected move(index: number, change: number): void {
    const questions = [...this.setup().questions];
    [questions[index], questions[index + change]] = [questions[index + change], questions[index]];
    this.setQuestions(questions);
  }

  protected edit(id: string, changes: Partial<FormQuestion>): void {
    this.setQuestions(this.setup().questions.map((question) => (question.id === id ? { ...question, ...changes } : question)));
  }

  /** A must-have answer also makes the question required. */
  protected setMust(id: string, mustAnswer: string | null): void {
    this.edit(id, mustAnswer === null ? { mustAnswer } : { mustAnswer, required: true });
  }

  protected setOption(question: FormQuestion, index: number, text: string): void {
    const options = question.options.map((option, position) => (position === index ? text : option));
    const mustAnswer = question.mustAnswer === question.options[index] ? text : question.mustAnswer;
    this.edit(question.id, { options, mustAnswer });
  }

  protected removeOption(question: FormQuestion, index: number): void {
    const mustAnswer = question.mustAnswer === question.options[index] ? null : question.mustAnswer;
    this.edit(question.id, { options: question.options.filter((_, position) => position !== index), mustAnswer });
  }

  protected save(): void {
    if (!this.setup().questions.length) {
      this.message.warning('Add at least one question');
      return;
    }
    const unfinished = this.rows().findIndex((row) => row.problem);
    if (unfinished >= 0) {
      this.message.warning(`Question ${unfinished + 1}: ${this.rows()[unfinished].problem}`);
      return;
    }
    this.saving.set(true);
    this.jobService.saveFormSetup(this.setup()).pipe(finalize(() => this.saving.set(false))).subscribe(() => {
      this.message.success('Form saved');
      void this.router.navigate(['/admin/jobs', this.jobId(), 'flow']);
    });
  }

  protected setQuestions(questions: FormQuestion[]): void {
    this.setup.update((setup) => ({ ...setup, questions }));
  }
}
