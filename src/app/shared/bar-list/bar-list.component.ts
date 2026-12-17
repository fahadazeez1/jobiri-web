import { Component, computed, input } from '@angular/core';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { ChartPoint } from '../../core/models/chart-point.model';

@Component({
  selector: 'app-bar-list',
  imports: [NzTooltipModule],
  template: `
    <ul>
      @for (row of rows(); track row.label) {
        <li nz-tooltip [nzTooltipTitle]="row.hint">
          <span class="name">{{ row.label }}</span>
          <span class="track"><i [style.width.%]="row.percent"></i></span>
          <span class="num value">{{ row.value }}{{ unit() }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    ul { display: grid; gap: 4px; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: minmax(84px, 30%) minmax(0, 1fr) 46px; align-items: center; gap: 12px; padding: 5px 0; }
    .name { font-size: 13px; line-height: 1.3; }
    .track { height: 14px; }
    i { display: block; height: 100%; min-width: 3px; border-radius: 0 2px 2px 0; background: var(--chart); transition: width 0.4s ease; }
    .value { font-weight: 600; text-align: right; }
  `,
})
export class BarList {
  readonly points = input.required<ChartPoint[]>();
  readonly unit = input('');
  /** The value that fills the whole bar. Uses the largest value when empty. */
  readonly max = input<number | null>(null);

  protected readonly rows = computed(() => {
    const top = this.max() ?? Math.max(...this.points().map((point) => point.value), 1);
    return this.points().map((point) => ({ ...point, percent: (point.value / top) * 100 }));
  });
}
