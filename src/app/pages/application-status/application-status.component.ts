import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Candidate, CandidateStage } from '../../core/models/candidate.model';
import { FlowStep, FlowStepType } from '../../core/models/flow-step.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { FlowTrack } from '../../shared/flow-track/flow-track.component';
import { NextStep } from '../../shared/next-step/next-step.component';

interface Milestone {
  title: string;
  detail: string;
  state: 'done' | 'failed' | 'waiting';
}

const STOPPED: Partial<Record<CandidateStage, string>> = {
  'form-failed': 'One of your answers does not match what this job needs, so the next steps stay closed.',
  'resume-failed': 'Your resume score is below the pass mark, so the next steps stay closed.',
  'assessment-failed': 'Your test score is below the pass mark, so the next steps stay closed.',
  'coding-failed': 'Your coding score is below the pass mark, so the next steps stay closed.',
};

@Component({
  selector: 'app-application-status',
  imports: [RouterLink, NzButtonModule, NzIconModule, FlowTrack, NextStep],
  templateUrl: './application-status.component.html',
  styleUrl: './application-status.component.scss',
})
export class ApplicationStatus {
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly flow = inject(ApplicationFlowService);

  private readonly helper = inject(HelperService);

  readonly jobId = input.required<string>();

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly candidate = this.flow.candidate;
  protected readonly stopped = computed(() => STOPPED[this.candidate()?.stage ?? 'test-invited'] ?? null);
  protected readonly waiting = this.flow.waitingInvite;
  protected readonly waitingUntil = computed(() => {
    const invite = this.waiting();
    return invite ? this.helper.formatWhen(invite.sendAt) : '';
  });
  protected readonly canContinue = computed(() => this.flow.nextPage() !== 'status');
  protected readonly milestones = computed<Milestone[]>(() => {
    const candidate = this.candidate();
    const decided = candidate?.stage === 'selected' || candidate?.stage === 'not-selected';
    const steps = this.jobService.path(this.jobId());
    const decision = this.stopped() ? 'Not reached' : `A person at ${this.organisation} will decide and email you`;
    return [
      ...steps.map((step) => this.toMilestone(step, candidate)),
      { title: 'Decision', detail: decided ? 'Made. Check your email' : decision, state: decided ? 'done' : 'waiting' },
    ];
  });

  /** Demo shortcut. */
  protected skipWait(): void {
    this.candidateService.sendInviteNow(this.candidate()?.id ?? '').subscribe();
  }

  private toMilestone(step: FlowStep, candidate: Candidate | undefined): Milestone {
    if (!candidate || !this.candidateService.hasDone(candidate, step.type)) {
      const detail = this.stopped() ? 'Not opened' : 'Not started. We will email you when it opens';
      return { title: step.name, detail, state: 'waiting' };
    }
    if (step.type === 'form') {
      const passed = candidate.formAnswers.every((answer) => answer.accepted);
      return { title: step.name, detail: passed ? 'Sent' : 'An answer did not match what this job needs', state: passed ? 'done' : 'failed' };
    }
    if (step.type === 'ai-interview') {
      return { title: step.name, detail: 'Completed', state: 'done' };
    }
    const scores: Partial<Record<FlowStepType, number | null>> = {
      'resume-match': candidate.resumeReport?.score, assessment: candidate.testScore, 'coding-test': candidate.coding?.score,
    };
    const score = scores[step.type] ?? 0;
    const passed = score >= step.passMark;
    return { title: step.name, detail: `You scored ${score} out of 10. The pass mark is ${step.passMark}`, state: passed ? 'done' : 'failed' };
  }
}
