import { Component, computed, input } from '@angular/core';
import { CandidateStage } from '../../core/models/candidate.model';

interface Progress {
  reached: number;
  stopped: boolean;
}

const STEPS = ['Tests', 'AI interview', 'Shortlist', 'Selected'];

/** reached: steps the person has cleared. stopped: they did not clear the next one. */
const PROGRESS: Record<CandidateStage, Progress> = {
  'form-failed': { reached: 0, stopped: true },
  'resume-failed': { reached: 0, stopped: true },
  'test-invited': { reached: 0, stopped: false },
  'coding-failed': { reached: 0, stopped: true },
  'assessment-failed': { reached: 0, stopped: true },
  'interview-invited': { reached: 1, stopped: false },
  'interview-failed': { reached: 1, stopped: true },
  'interview-passed': { reached: 2, stopped: false },
  shortlisted: { reached: 3, stopped: false },
  selected: { reached: 4, stopped: false },
  'not-selected': { reached: 2, stopped: true },
};

/** Where one person is in the hiring flow. */
@Component({
  selector: 'app-flow-track',
  template: `
    <ol [class.labelled]="labels()" [attr.aria-label]="summary()">
      @for (step of steps(); track step.name) {
        <li [class]="step.state"><i></i>@if (labels()) {<span>{{ step.name }}</span>}</li>
      }
    </ol>
  `,
  styles: `
    ol { display: flex; gap: 4px; padding: 0; list-style: none; }
    li { flex: 1; min-width: 22px; }
    i { display: block; height: 6px; border-radius: 2px; background: var(--line); }
    .done i { background: var(--chart); }
    .now i { background: linear-gradient(90deg, var(--accent) 45%, var(--accent-soft) 45%); }
    .stop i { background: repeating-linear-gradient(90deg, #fca5a5 0 4px, transparent 4px 8px); }
    .labelled { gap: 8px; }
    .labelled i { height: 8px; }
    span { display: block; margin-top: 6px; color: var(--ink-soft); font-size: 13px; }
    .done span, .now span { color: var(--ink); font-weight: 500; }
  `,
})
export class FlowTrack {
  readonly stage = input.required<CandidateStage>();
  readonly labels = input(false);

  protected readonly steps = computed(() => {
    const { reached, stopped } = PROGRESS[this.stage()];
    return STEPS.map((name, index) => ({
      name,
      state: index < reached ? 'done' : index > reached ? 'ahead' : stopped ? 'stop' : 'now',
    }));
  });
  protected readonly summary = computed(() => `${PROGRESS[this.stage()].reached} of ${STEPS.length} steps cleared`);
}
