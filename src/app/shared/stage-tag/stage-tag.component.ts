import { Component, computed, input } from '@angular/core';
import { CandidateStage } from '../../core/models/candidate.model';

interface StageView {
  label: string;
  tone: 'pass' | 'review' | 'reject' | 'neutral';
}

const STAGES: Record<CandidateStage, StageView> = {
  'form-failed': { label: 'Did not qualify', tone: 'reject' },
  'resume-failed': { label: 'Resume did not match', tone: 'reject' },
  'test-invited': { label: 'Taking the tests', tone: 'review' },
  'coding-failed': { label: 'Did not pass coding', tone: 'reject' },
  'assessment-failed': { label: 'Did not pass test', tone: 'reject' },
  'interview-invited': { label: 'Invited to interview', tone: 'review' },
  'interview-failed': { label: 'Did not pass interview', tone: 'reject' },
  'interview-passed': { label: 'Passed interview', tone: 'neutral' },
  shortlisted: { label: 'Shortlisted', tone: 'pass' },
  selected: { label: 'Selected', tone: 'pass' },
  'not-selected': { label: 'Not selected', tone: 'reject' },
};

@Component({
  selector: 'app-stage-tag',
  template: `<span class="tag" [class]="view().tone">{{ view().label }}</span>`,
  styles: `
    .tag { display: inline-block; padding: 2px 9px; border-radius: 2px; font-size: 13px; font-weight: 500; white-space: nowrap; }
    .pass { background: var(--pass-soft); color: var(--pass); }
    .review { background: var(--review-soft); color: var(--review); }
    .reject { background: var(--reject-soft); color: var(--reject); }
    .neutral { background: var(--brand-soft); color: var(--brand); }
  `,
})
export class StageTag {
  readonly stage = input.required<CandidateStage>();
  protected readonly view = computed(() => STAGES[this.stage()]);
}
