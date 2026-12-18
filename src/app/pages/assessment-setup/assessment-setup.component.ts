import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { AssessmentQuestion } from '../../core/models/assessment-question.model';
import { AssessmentSetup } from '../../core/models/assessment-setup.model';
import { JobService } from '../../core/services/job.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { WriteQuestions } from '../../shared/write-questions/write-questions.component';

@Component({
  selector: 'app-assessment-setup',
  imports: [FormsModule, RouterLink, NzButtonModule, NzIconModule, NzInputModule, NzInputNumberModule, DotLoader, WriteQuestions],
  templateUrl: './assessment-setup.component.html',
  styleUrl: './assessment-setup.component.scss',
})
export class AssessmentSetupPage {
  private readonly jobService = inject(JobService);
  private readonly message = inject(NzMessageService);
  private readonly router = inject(Router);

  readonly jobId = input.required<string>();

  protected readonly minOptions = ConstantExtension.MIN_OPTIONS;
  protected readonly maxOptions = ConstantExtension.MAX_OPTIONS;
  protected readonly letters = ['A', 'B', 'C', 'D', 'E', 'F'];

  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly passMark = computed(() => this.jobService.passMark(this.jobId(), 'assessment'));
  protected readonly setup = linkedSignal<AssessmentSetup>(() => this.jobService.getAssessmentSetup(this.jobId()));
  protected readonly openId = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly rows = computed(() =>
    this.setup().questions.map((question) => ({
      question,
      problem: this.jobService.questionProblem(question),
      correct: question.answerIndex === null ? '' : question.options[question.answerIndex],
    })),
  );
  protected readonly totalMarks = computed(() => this.setup().questions.reduce((sum, question) => sum + question.marks, 0));
  protected readonly unfinished = computed(() => this.rows().filter((row) => row.problem).length);

  protected setMinutes(minutes: number | null): void {
    this.setup.update((setup) => ({ ...setup, minutes: minutes ?? ConstantExtension.ASSESSMENT_MINUTES }));
  }

  protected toggle(id: string): void {
    this.openId.update((openId) => (openId === id ? null : id));
  }

  protected add(): void {
    const question: AssessmentQuestion = {
      id: `new-${Date.now()}`, text: '', options: ['', '', '', ''], answerIndex: null, marks: 1,
    };
    this.setQuestions([...this.setup().questions, question]);
    this.openId.set(question.id);
  }

  protected remove(id: string): void {
    this.setQuestions(this.setup().questions.filter((question) => question.id !== id));
  }

  protected edit(id: string, changes: Partial<AssessmentQuestion>): void {
    this.change(id, (question) => ({ ...question, ...changes }));
  }

  protected editOption(id: string, index: number, text: string): void {
    this.change(id, (question) => ({
      ...question,
      options: question.options.map((option, position) => (position === index ? text : option)),
    }));
  }

  protected addOption(id: string): void {
    this.change(id, (question) => ({ ...question, options: [...question.options, ''] }));
  }

  protected removeOption(id: string, index: number): void {
    this.change(id, (question) => ({
      ...question,
      options: question.options.filter((_, position) => position !== index),
      answerIndex: this.answerAfterRemoval(question.answerIndex, index),
    }));
  }

  protected save(): void {
    const setup = this.setup();
    if (!setup.questions.length) {
      this.message.warning('Add at least one question');
      return;
    }
    const unfinished = this.rows().findIndex((row) => row.problem);
    if (unfinished >= 0) {
      const row = this.rows()[unfinished];
      this.openId.set(row.question.id);
      this.message.warning(`Question ${unfinished + 1}: ${row.problem}`);
      return;
    }
    this.saving.set(true);
    this.jobService.saveAssessmentSetup(setup).pipe(finalize(() => this.saving.set(false))).subscribe(() => {
      this.message.success('Test questions saved');
      void this.router.navigate(['/admin/jobs', setup.jobId, 'flow']);
    });
  }

  /** Keeps the same option marked as correct when another one is removed. */
  private answerAfterRemoval(answerIndex: number | null, removedIndex: number): number | null {
    if (answerIndex === null || answerIndex === removedIndex) {
      return null;
    }
    return answerIndex > removedIndex ? answerIndex - 1 : answerIndex;
  }

  private change(id: string, update: (question: AssessmentQuestion) => AssessmentQuestion): void {
    this.setQuestions(this.setup().questions.map((question) => (question.id === id ? update(question) : question)));
  }

  protected setQuestions(questions: AssessmentQuestion[]): void {
    this.setup.update((setup) => ({ ...setup, questions }));
  }
}
