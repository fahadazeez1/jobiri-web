import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { CodingQuestion } from '../../core/models/coding-question.model';
import { CodingAnswer } from '../../core/models/coding-result.model';
import { CodingRun } from '../../core/models/coding-run.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { CodeRunnerService } from '../../core/services/code-runner.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { WindowCheckService } from '../../core/services/window-check.service';
import { CodeEditor } from '../../shared/code-editor/code-editor.component';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { NextStep } from '../../shared/next-step/next-step.component';
import { PasteGuard, PasteGuardEvent } from '../../shared/paste-guard/paste-guard.directive';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';
import { TestResults } from '../../shared/test-results/test-results.component';

const MS_PER_MINUTE = 60_000;

@Component({
  selector: 'app-coding-test',
  imports: [RouterLink, NzButtonModule, NzIconModule, CodeEditor, DotLoader, NextStep, PasteGuard, ScoreBadge, TestResults],
  templateUrl: './coding-test.component.html',
  styleUrl: './coding-test.component.scss',
})
export class CodingTest {
  private readonly helper = inject(HelperService);
  private readonly message = inject(NzMessageService);
  private readonly jobService = inject(JobService);
  private readonly codeRunner = inject(CodeRunnerService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly setup = computed(() => this.jobService.getCodingSetup(this.jobId()));
  protected readonly passMark = computed(() => this.jobService.passMark(this.jobId(), 'coding-test'));
  protected readonly draft = this.applicationService.draft;
  protected readonly result = computed(() => this.flow.candidate()?.coding ?? null);
  protected readonly passed = computed(() => (this.result()?.score ?? 0) >= this.passMark());
  protected readonly phase = computed(() => {
    if (this.result()) {
      return 'result';
    }
    return this.draft().codingEndsAt === null ? 'intro' : 'running';
  });

  protected readonly index = signal(0);
  protected readonly question = computed(() => this.setup().questions[this.index()]);
  protected readonly code = computed(() => this.codeFor(this.question()));
  protected readonly examples = computed(() => this.question().tests.filter((test) => !test.hidden));
  protected readonly runs = signal<Record<string, CodingRun>>({});
  protected readonly run = computed(() => this.runs()[this.question().id]);
  protected readonly running = signal(false);
  protected readonly submitting = signal(false);
  protected readonly warnings = computed(() => this.draft().flags.length + this.draft().tabSwitches);

  private readonly now = signal(Date.now());
  protected readonly secondsLeft = computed(() => Math.max(Math.ceil(((this.draft().codingEndsAt ?? 0) - this.now()) / 1000), 0));
  protected readonly timeLeft = computed(() => this.helper.formatTime(this.secondsLeft()));

  constructor() {
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    inject(WindowCheckService).leaves().pipe(takeUntilDestroyed()).subscribe(() => this.onLeft());
  }

  protected start(): void {
    this.now.set(Date.now());
    this.applicationService.update({ codingEndsAt: Date.now() + this.setup().minutes * MS_PER_MINUTE });
  }

  protected write(code: string): void {
    this.applicationService.update({ code: { ...this.draft().code, [this.question().id]: code } });
  }

  protected async runCode(): Promise<void> {
    const question = this.question();
    this.running.set(true);
    const run = await this.codeRunner.run(question, this.codeFor(question), false);
    this.runs.update((runs) => ({ ...runs, [question.id]: run }));
    this.running.set(false);
  }

  /** Runs every test, hidden ones too. Each test a question passes earns an equal share of its marks. */
  protected async submit(): Promise<void> {
    if (this.submitting()) {
      return;
    }
    this.submitting.set(true);
    const { questions, minutes } = this.setup();
    const answers = await Promise.all(questions.map((question) => this.grade(question)));
    const total = questions.reduce((sum, question) => sum + question.marks, 0);
    const earned = answers.reduce((sum, answer) => sum + answer.earned, 0);
    const score = this.round((earned / total) * ConstantExtension.MAX_SCORE);
    const minutesTaken = Math.max(1, Math.round(minutes - this.secondsLeft() / 60));
    this.candidateService.submitCoding(this.draft(), { score, minutesTaken, answers }).pipe(finalize(() => this.submitting.set(false))).subscribe((candidate) => {
      this.applicationService.stepSent(candidate.id);
    });
  }

  /** Demo shortcut. Uses the expected answer HR wrote. */
  protected fill(correctly: boolean): void {
    const code = this.setup().questions.map((question) => [question.id, correctly ? question.solution : question.starterCode]);
    this.applicationService.update({ code: Object.fromEntries(code) });
  }

  protected onCaught({ label, characters, sample }: PasteGuardEvent): void {
    const started = (this.draft().codingEndsAt ?? 0) - this.setup().minutes * MS_PER_MINUTE;
    const time = this.helper.formatTime(Math.max((Date.now() - started) / 1000, 0));
    this.applicationService.addFlag({ time, label, detail: `Coding test: ${characters} characters, starting with "${sample}"` });
    this.message.warning(`${label}. The hiring team will see this.`);
  }

  private onLeft(): void {
    if (this.phase() === 'running') {
      this.applicationService.update({ tabSwitches: this.draft().tabSwitches + 1 });
    }
  }

  private async grade(question: CodingQuestion): Promise<CodingAnswer> {
    const { title, prompt, solution, marks } = question;
    const code = this.codeFor(question);
    const run = await this.codeRunner.run(question, code, true);
    return { title, prompt, code, solution, marks, run, earned: this.round((marks * run.passed) / run.total) };
  }

  private codeFor(question: CodingQuestion): string {
    return this.draft().code[question.id] ?? question.starterCode;
  }

  private round(value: number): number {
    return Math.round(value * 10) / 10;
  }

  private tick(): void {
    this.now.set(Date.now());
    if (this.phase() === 'running' && this.secondsLeft() === 0) {
      void this.submit();
    }
  }
}
