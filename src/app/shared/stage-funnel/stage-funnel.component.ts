import { Component, input } from '@angular/core';
import { StageCount } from '../../core/models/stage-count.model';

@Component({
  selector: 'app-stage-funnel',
  template: `
    <ol>
      @for (row of stages(); track row.label) {
        <li [class.last]="$last">
          <span class="label">{{ row.label }}</span>
          <span class="track"><span class="bar" [style.width.%]="row.percent"></span></span>
          <span class="count num">{{ row.count }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    ol { display: grid; gap: 10px; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: 150px minmax(0, 1fr) 44px; align-items: center; gap: 14px; }
    .label { font-size: 13px; }
    .track { height: 26px; border-radius: 2px; background: var(--brand-soft); overflow: hidden; }
    .bar { display: block; height: 100%; min-width: 4px; border-radius: 2px; background: var(--brand); transition: width 0.5s ease; }
    .last .bar { background: var(--accent); }
    .count { font-size: 17px; font-weight: 600; text-align: right; }
    @media (max-width: 560px) {
      li { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; }
      .track { grid-column: 1 / -1; grid-row: 2; height: 16px; }
    }
  `,
})
export class StageFunnel {
  readonly stages = input.required<StageCount[]>();
}
