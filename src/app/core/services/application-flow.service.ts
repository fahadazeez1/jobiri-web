import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { ApplyPage } from '../models/apply-page.model';
import { CandidateStage } from '../models/candidate.model';
import { FlowStepType } from '../models/flow-step.model';
import { ApplicationService } from './application.service';
import { CandidateService } from './candidate.service';
import { JobService } from './job.service';

const STEP_PAGES: Partial<Record<FlowStepType, ApplyPage>> = {
  form: 'form', 'resume-match': 'resume', assessment: 'assessment', 'coding-test': 'coding', 'ai-interview': 'interview',
};
const PAGE_STEPS = new Map(Object.entries(STEP_PAGES).map(([type, page]) => [page, type as FlowStepType]));
/** These show the person their own result after they send it. */
const RESULT_PAGES: ReadonlySet<ApplyPage> = new Set(['resume', 'assessment', 'coding']);
/** Only these stages may open another step. Below the pass mark, every other page stays shut. */
const OPEN_STAGES: ReadonlySet<CandidateStage> = new Set(['test-invited', 'interview-invited']);

const FAILED_PAGES: Partial<Record<CandidateStage, ApplyPage>> = {
  'form-failed': 'form', 'resume-failed': 'resume', 'assessment-failed': 'assessment', 'coding-failed': 'coding', 'interview-failed': 'interview',
};

/** Decides which page a candidate may open. It reads saved results, so changing the URL does not help. */
@Injectable({ providedIn: 'root' })
export class ApplicationFlowService {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly draft = inject(ApplicationService).draft;

  readonly candidate = computed(() => this.candidateService.findCandidate(this.draft().candidateId ?? ''));

  /** HR's order. Details come just before the AI interview, or last when there is no interview. */
  readonly pages = computed<ApplyPage[]>(() => {
    const pages = this.jobService.path(this.draft().jobId).flatMap((step) => STEP_PAGES[step.type] ?? []);
    const interview = pages.indexOf('interview');
    pages.splice(interview < 0 ? pages.length : interview, 0, 'details');
    return pages;
  });

  /** Where this person stopped, or null. */
  readonly failedPage = computed(() => FAILED_PAGES[this.candidate()?.stage ?? 'test-invited'] ?? null);

  private readonly now = toSignal(interval(1000));
  /** The next link when it has not been sent yet. Until then the next step stays closed. */
  readonly waitingInvite = computed(() => {
    this.now();
    const invite = this.candidate()?.nextInvite;
    return invite && new Date(invite.sendAt).getTime() > Date.now() ? invite : null;
  });

  readonly nextPage = computed<ApplyPage>(() => {
    const { email, candidateId } = this.draft();
    const candidate = this.candidate();
    if (!email || (candidateId && !candidate)) {
      return 'verify';
    }
    if (candidate && (!OPEN_STAGES.has(candidate.stage) || this.waitingInvite())) {
      return 'status';
    }
    const waiting = this.pages().filter((page) => !this.isDone(page));
    // HR can invite someone by hand, and then the remaining tests no longer hold them back.
    const invited = candidate?.stage === 'interview-invited' ? waiting.filter((page) => page === 'details' || page === 'interview') : waiting;
    return invited[0] ?? 'status';
  });

  isDone(page: ApplyPage): boolean {
    const candidate = this.candidate();
    const type = PAGE_STEPS.get(page);
    if (page === 'verify') {
      return !!this.draft().email;
    }
    if (!candidate) {
      return false;
    }
    return type ? this.candidateService.hasDone(candidate, type) : page === 'details' && candidate.skills.length > 0;
  }

  canOpen(page: ApplyPage): boolean {
    return page === this.nextPage() || page === 'status' || page === 'verify' || (RESULT_PAGES.has(page) && this.isDone(page));
  }
}
