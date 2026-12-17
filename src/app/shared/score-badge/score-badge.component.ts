import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { HelperService } from '../../core/services/helper.service';

@Component({
  selector: 'app-score-badge',
  imports: [DecimalPipe],
  template: `
    @if (score() === null) {
      <span class="muted">Not yet</span>
    } @else {
      <span class="num" [class]="tone()"><strong>{{ score() | number: '1.1-1' }}</strong><small>/10</small></span>
    }
  `,
  styles: `
    span { white-space: nowrap; }
    strong { font-weight: 600; }
    small { color: var(--ink-soft); font-size: 0.75em; margin-left: 1px; }
    .pass strong { color: var(--pass); }
    .review strong { color: var(--review); }
    .reject strong { color: var(--reject); }
  `,
})
export class ScoreBadge {
  private readonly helper = inject(HelperService);
  readonly score = input.required<number | null>();
  protected readonly tone = computed(() => this.helper.scoreTone(this.score() ?? 0));
}
