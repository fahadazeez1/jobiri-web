import { Component, computed, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';

const WIDTH = 120;
const HEIGHT = 34;

@Component({
  selector: 'app-stat-tile',
  imports: [NzIconModule],
  template: `
    <div class="top"><span class="label">{{ label() }}</span><nz-icon [nzType]="icon()" /></div>
    <strong>{{ value() }}</strong>
    <div class="foot">
      <span class="note">{{ note() }}</span>
      @if (trend().length) {
        <svg [attr.viewBox]="viewBox" aria-hidden="true"><polyline [attr.points]="line()" /></svg>
      }
    </div>
  `,
  styles: `
    :host { display: grid; align-content: space-between; padding: 18px 20px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }
    .top { display: flex; align-items: center; justify-content: space-between; }
    .label { color: var(--ink-soft); font-size: 13px; }
    nz-icon { color: var(--chart); font-size: 15px; }
    strong { margin: 8px 0 6px; font-size: 26px; font-weight: 600; line-height: 1; letter-spacing: 0; }
    .foot { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; min-height: 34px; }
    .note { color: var(--ink-soft); font-size: 13px; line-height: 1.35; }
    svg { flex: none; width: 92px; height: 30px; overflow: visible; }
    polyline { fill: none; stroke: var(--chart); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class StatTile {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly note = input('');
  readonly icon = input.required<string>();
  readonly trend = input<number[]>([]);

  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly line = computed(() => {
    const values = this.trend();
    const top = Math.max(...values, 1);
    return values
      .map((value, index) => `${(index / Math.max(values.length - 1, 1)) * WIDTH},${HEIGHT - (value / top) * HEIGHT}`)
      .join(' ');
  });
}
