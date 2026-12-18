import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { CodingQuestion } from '../../core/models/coding-question.model';
import { CodingRun } from '../../core/models/coding-run.model';
import { CodingSetup } from '../../core/models/coding-setup.model';
import { CodingTestCase } from '../../core/models/coding-test-case.model';
import { CodeRunnerService } from '../../core/services/code-runner.service';
import { ContentService } from '../../core/services/content.service';
import { JobService } from '../../core/services/job.service';
import { CodeEditor } from '../../shared/code-editor/code-editor.component';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { TestResults } from '../../shared/test-results/test-results.component';
import { WriteQuestions } from '../../shared/write-questions/write-questions.component';

@Component({
  selector: 'app-coding-setup',
  imports: [
    FormsModule, RouterLink, NzButtonModule, NzCheckboxModule, NzIconModule, NzInputModule, NzInputNumberModule, CodeEditor, DotLoader, TestResults, WriteQuestions,
  ],
  templateUrl: './coding-setup.component.html',
  styleUrl: './coding-setup.component.scss',
})
export class CodingSetupPage {
  private readonly contentService = inject(ContentService);
  private readonly jobService = inject(JobService);
  private readonly codeRunner = inject(CodeRunnerService);
  private readonly message = inject(NzMessageService);
  private readonly router = inject(Router);

  readonly jobId = input.required<string>();

  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly passMark = computed(() => this.jobService.passMark(this.jobId(), 'coding-test'));
  protected readonly setup = linkedSignal<CodingSetup>(() => this.jobService.getCodingSetup(this.jobId()));
  protected readonly openId = signal<string | null>(null);
  protected readonly checks = signal<Record<string, CodingRun>>({});
  protected readonly checking = signal(false);
  protected readonly saving = signal(false);

  protected readonly rows = computed(() =>
    this.setup().questions.map((question) => ({
      question,
      problem: this.jobService.codingProblem(question),
      hidden: question.tests.filter((test) => test.hidden).length,
      check: this.checks()[question.id],
    })),
  );
  protected readonly totalMarks = computed(() => this.setup().questions.reduce((sum, question) => sum + question.marks, 0));
  protected readonly library = computed(() => {
    const used = new Set(this.setup().questions.map((question) => question.id));
    return this.contentService.content().codingLibrary.filter((question) => !used.has(question.id));
  });

  protected setMinutes(minutes: number | null): void {
    this.setup.update((setup) => ({ ...setup, minutes: minutes ?? ConstantExtension.CODING_MINUTES }));
  }

  protected setBlockPaste(blockPaste: boolean): void {
    this.setup.update((setup) => ({ ...setup, blockPaste }));
  }

  protected toggle(id: string): void {
    this.openId.update((openId) => (openId === id ? null : id));
  }

  protected add(): void {
    this.addQuestion({
      id: `c-${Date.now()}`, title: '', prompt: '', functionName: 'solve', marks: 5,
      starterCode: 'function solve(input) {\n  // Write your code here\n}\n', solution: '',
      tests: [{ id: 't1', input: '', expected: '', hidden: false }],
    });
  }

  protected addQuestion(question: CodingQuestion): void {
    this.setQuestions([...this.setup().questions, question]);
    this.openId.set(question.id);
  }

  /** The AI can be wrong about its own answers, so a question that fails its tests is left out. */
  protected async useQuestions(written: CodingQuestion[]): Promise<void> {
    const ready = written.filter((question) => !this.jobService.codingProblem(question));
    const runs = await Promise.all(ready.map((question) => this.runExpected(question)));
    const working = ready.filter((_, index) => runs[index].passed === runs[index].total);
    if (!working.length) {
      this.message.warning('The AI answers did not pass their own tests. Please try again');
      return;
    }
    this.setQuestions(working);
  }

  protected remove(id: string): void {
    this.setQuestions(this.setup().questions.filter((question) => question.id !== id));
  }

  /** An edited question has to be checked again. */
  protected edit(id: string, changes: Partial<CodingQuestion>): void {
    this.setQuestions(this.setup().questions.map((question) => (question.id === id ? { ...question, ...changes } : question)));
    this.checks.update(({ [id]: _, ...others }) => others);
  }

  protected addTest({ id, tests }: CodingQuestion): void {
    this.edit(id, { tests: [...tests, { id: `t-${Date.now()}`, input: '', expected: '', hidden: true }] });
  }

  protected editTest({ id, tests }: CodingQuestion, testId: string, changes: Partial<CodingTestCase>): void {
    this.edit(id, { tests: tests.map((test) => (test.id === testId ? { ...test, ...changes } : test)) });
  }

  protected removeTest({ id, tests }: CodingQuestion, testId: string): void {
    this.edit(id, { tests: tests.filter((test) => test.id !== testId) });
  }

  protected async check(question: CodingQuestion): Promise<void> {
    const problem = this.jobService.codingProblem(question);
    if (problem) {
      this.message.warning(problem);
      return;
    }
    this.checking.set(true);
    await this.runExpected(question);
    this.checking.set(false);
  }

  /** The expected answer must pass its own tests, or nobody could. */
  protected async save(): Promise<void> {
    if (!this.setup().questions.length) {
      this.message.warning('Add at least one question');
      return;
    }
    const unfinished = this.rows().findIndex((row) => row.problem);
    if (unfinished >= 0) {
      this.openId.set(this.rows()[unfinished].question.id);
      this.message.warning(`Question ${unfinished + 1}: ${this.rows()[unfinished].problem}`);
      return;
    }
    this.saving.set(true);
    const runs = await Promise.all(this.setup().questions.map((question) => this.runExpected(question)));
    const failing = runs.findIndex((run) => run.passed < run.total);
    if (failing >= 0) {
      this.saving.set(false);
      this.openId.set(this.setup().questions[failing].id);
      this.message.warning(`Question ${failing + 1}: your expected answer does not pass every test`);
      return;
    }
    this.jobService.saveCodingSetup(this.setup()).pipe(finalize(() => this.saving.set(false))).subscribe(() => {
      this.message.success('Coding test saved');
      void this.router.navigate(['/admin/jobs', this.jobId(), 'flow']);
    });
  }

  private async runExpected(question: CodingQuestion): Promise<CodingRun> {
    const run = await this.codeRunner.run(question, question.solution, true);
    this.checks.update((checks) => ({ ...checks, [question.id]: run }));
    return run;
  }

  private setQuestions(questions: CodingQuestion[]): void {
    this.setup.update((setup) => ({ ...setup, questions }));
  }
}
