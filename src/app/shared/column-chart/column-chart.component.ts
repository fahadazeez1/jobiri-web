import { Component, computed, input } from '@angular/core';
import { NzTooltipModule } from 'ng-zorro-antd/tooltip';
import { ChartPoint } from '../../core/models/chart-point.model';

const NICE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500];
const GRID_LINES = 4;

/** One series of columns. Hover or tab to a column for its exact value. */
@Component({
  selector: 'app-column-chart',
  imports: [NzTooltipModule],
  template: `
    <div class="plot" [style.height.px]="height()" role="list" [attr.aria-label]="label()">
      @for (tick of scale().ticks; track tick) {
        <span class="grid" [style.bottom.%]="(tick / scale().top) * 100"><em class="num">{{ tick }}</em></span>
      }
      @for (bar of bars(); track bar.label) {
        <div class="slot" role="listitem" tabindex="0" nz-tooltip [nzTooltipTitle]="bar.hint" [attr.aria-label]="bar.hint">
          <i [style.height.%]="bar.percent" [class.muted-bar]="bar.muted"></i>
        </div>
      }
    </div>
    <div class="axis" aria-hidden="true">
      @for (bar of bars(); track bar.label) {
        <span>{{ bar.axis }}</span>
      }
    </div>
  `,
  styles: `
    :host { display: block; padding-left: 30px; }
    .plot { position: relative; display: flex; align-items: flex-end; border-bottom: 1px solid var(--line-strong); }
    .grid { position: absolute; left: 0; right: 0; border-top: 1px solid var(--line); pointer-events: none; }
    em { position: absolute; right: 100%; top: -9px; width: 26px; padding-right: 8px; color: var(--ink-soft); font-size: 12px; font-style: normal; text-align: right; }
    .slot { position: relative; display: flex; flex: 1; align-items: flex-end; justify-content: center; height: 100%; padding: 0 1px; outline-offset: -2px; }
    .slot:hover { background: rgb(102 102 242 / 6%); }
    i { display: block; width: min(24px, 76%); border-radius: 2px 2px 0 0; background: var(--chart); transition: height 0.4s ease; }
    .muted-bar { background: #d2d2fb; }
    .axis { display: flex; margin-top: 7px; }
    .axis span { flex: 1; width: 0; overflow: visible; color: var(--ink-soft); font-size: 12px; text-align: center; white-space: nowrap; display: flex; justify-content: center; }
  `,
})
export class ColumnChart {
  readonly points = input.required<ChartPoint[]>();
  readonly label = input.required<string>();
  readonly height = input(190);
  /** Show every nth label, so long axes stay readable. */
  readonly labelEvery = input(1);
  /** Columns before this position are drawn in a quieter tone. */
  readonly mutedBefore = input(0);

  protected readonly scale = computed(() => {
    const highest = Math.max(...this.points().map((point) => point.value), 1);
    const step = NICE_STEPS.find((size) => size * GRID_LINES >= highest) ?? Math.ceil(highest / GRID_LINES);
    const count = Math.ceil(highest / step);
    return { top: step * count, ticks: Array.from({ length: count }, (_, index) => step * (index + 1)) };
  });

  protected readonly bars = computed(() => {
    const lastIndex = this.points().length - 1;
    return this.points().map((point, index) => ({
      ...point,
      percent: (point.value / this.scale().top) * 100,
      muted: index < this.mutedBefore(),
      axis: (lastIndex - index) % this.labelEvery() === 0 ? point.label : '',
    }));
  });
}
