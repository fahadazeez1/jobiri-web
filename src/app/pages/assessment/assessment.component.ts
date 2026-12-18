import { Component, DestroyRef, computed, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { TestAnswer } from '../../core/models/test-answer.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { WindowCheckService } from '../../core/services/window-check.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { NextStep } from '../../shared/next-step/next-step.component';
import { PasteGuard, PasteGuardEvent } from '../../shared/paste-guard/paste-guard.directive';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';

type Phase = 'intro' | 'running' | 'result';

@Component({
  selector: 'app-assessment',
  imports: [RouterLink, NzButtonModule, DotLoader, NextStep, PasteGuard, ScoreBadge],
  templateUrl: './assessment.component.html',
  styleUrl: './assessment.component.scss',
})
export class Assessment {
  private readonly helper = inject(HelperService);
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly setup = computed(() => this.jobService.getAssessmentSetup(this.jobId()));
  protected readonly questions = computed(() => this.setup().questions);
  private readonly checks = computed(() => new Set(this.jobService.getInterviewSetup(this.jobId()).integrityChecks));
  protected readonly draft = this.applicationService.draft;
  private readonly saved = untracked(() => this.flow.candidate()?.testScore ?? null);
  protected readonly phase = signal<Phase>(this.saved === null ? 'intro' : 'result');
  protected readonly index = signal(0);
  protected readonly answers = signal<ReadonlyMap<string, number>>(new Map());
  protected readonly secondsLeft = signal(0);
  protected readonly submitting = signal(false);
  protected readonly score = signal(this.saved ?? 0);

  protected readonly question = computed(() => this.questions()[this.index()]);
  protected readonly isLast = computed(() => this.index() === this.questions().length - 1);
  protected readonly unanswered = computed(() => this.questions().length - this.answers().size);
  protected readonly timeLeft = computed(() => this.helper.formatTime(this.secondsLeft()));
  protected readonly passMark = computed(() => this.jobService.passMark(this.jobId(), 'assessment'));
  protected readonly passed = computed(() => this.score() >= this.passMark());

  constructor() {
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    inject(WindowCheckService).leaves().pipe(takeUntilDestroyed()).subscribe(() => this.onLeft());
  }

  protected choose(option: number): void {
    this.answers.update((answers) => new Map(answers).set(this.question().id, option));
  }

  protected start(): void {
    this.secondsLeft.set(this.setup().minutes * 60);
    this.phase.set('running');
  }

  /** Demo shortcut. Uses the correct answers HR marked for this job. */
  protected fill(correctly: boolean): void {
    this.answers.set(
      new Map(
        this.questions().map((question) => {
          const answerIndex = question.answerIndex ?? 0;
          return [question.id, correctly ? answerIndex : (answerIndex + 1) % question.options.length];
        }),
      ),
    );
    this.index.set(this.questions().length - 1);
  }

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    const testAnswers = this.questions().map((question): TestAnswer => {
      const chosenIndex = this.answers().get(question.id);
      return {
        question: question.text,
        chosen: chosenIndex === undefined ? null : question.options[chosenIndex],
        correct: question.options[question.answerIndex ?? 0],
        marks: question.marks,
        isCorrect: chosenIndex !== undefined && chosenIndex === question.answerIndex,
      };
    });
    const total = testAnswers.reduce((sum, answer) => sum + answer.marks, 0);
    const earned = testAnswers.reduce((sum, answer) => sum + (answer.isCorrect ? answer.marks : 0), 0);
    const score = total ? Math.round((earned / total) * ConstantExtension.MAX_SCORE * 10) / 10 : 0;
    this.submitting.set(true);
    this.candidateService.submitTest(this.draft(), score, testAnswers).pipe(finalize(() => this.submitting.set(false))).subscribe((candidate) => {
      this.applicationService.stepSent(candidate.id);
      this.score.set(score);
      this.phase.set('result');
    });
  }

  protected onCaught({ label, characters, sample }: PasteGuardEvent): void {
    if (!this.checks().has('copy-paste')) {
      return;
    }
    const time = this.helper.formatTime(this.setup().minutes * 60 - this.secondsLeft());
    this.applicationService.addFlag({ time, label, detail: `Test: ${characters} characters, starting with "${sample}"` });
  }

  private onLeft(): void {
    if (this.phase() === 'running' && this.checks().has('tab-switch')) {
      this.applicationService.update({ tabSwitches: this.draft().tabSwitches + 1 });
    }
  }

  private tick(): void {
    if (this.phase() !== 'running' || this.submitting()) {
      return;
    }
    this.secondsLeft.update((seconds) => Math.max(seconds - 1, 0));
    if (this.secondsLeft() === 0) {
      this.submit();
    }
  }
}
