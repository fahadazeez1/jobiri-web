import { Component, computed, input } from '@angular/core';
import { StageCount } from '../../core/models/stage-count.model';

const WIDTH = 1000;
const HEIGHT = 170;
const MIN_HALF = 3;

/** The hiring funnel drawn as one ribbon. Its height at each stage is the share of people still in. */
@Component({
  selector: 'app-flow-ribbon',
  template: `
    <ol [style.--columns]="stages().length">
      @for (stage of stages(); track stage.label) {
        <li [class.last]="$last"><strong class="num">{{ stage.count }}</strong><span>{{ stage.label }}</span></li>
      }
    </ol>
    <svg [attr.viewBox]="viewBox" preserveAspectRatio="none" aria-hidden="true">
      @for (line of dividers(); track line) {
        <line [attr.x1]="line" [attr.x2]="line" y1="0" [attr.y2]="height" />
      }
      <path [attr.d]="path()" />
    </svg>
  `,
  styles: `
    :host { display: block; }
    ol { display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); padding: 0; list-style: none; }
    li { padding-right: 8px; }
    strong { display: block; color: var(--ink); font-size: 24px; font-weight: 600; line-height: 1.1; letter-spacing: 0; }
    li span { display: block; margin-top: 3px; color: var(--ink-soft); font-size: 13px; line-height: 1.3; }
    .last strong { padding-left: 10px; margin-left: -14px; border-left: 4px solid var(--accent); }
    svg { display: block; width: 100%; height: 150px; margin-top: 14px; }
    line { stroke: var(--line); stroke-width: 1; vector-effect: non-scaling-stroke; }
    path { fill: var(--chart); }
    @media (max-width: 560px) {
      strong { font-size: 22px; }
      li { padding-right: 4px; }
      li span { font-size: 10.5px; letter-spacing: 0; }
      svg { height: 100px; }
      .last strong { margin-left: 0; padding-left: 6px; border-left-width: 3px; }
    }
  `,
})
export class FlowRibbon {
  readonly stages = input.required<StageCount[]>();

  protected readonly height = HEIGHT;
  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly dividers = computed(() => this.stages().slice(1).map((_, index) => ((index + 1) * WIDTH) / this.stages().length));

  /** Flat inside each stage, then a smooth curve into the next one. */
  protected readonly path = computed(() => {
    const stages = this.stages();
    const step = WIDTH / stages.length;
    const bend = step * 0.42;
    const middle = HEIGHT / 2;
    const halves = stages.map((stage) => (stage.count ? Math.max((stage.percent / 100) * middle, MIN_HALF) : 0));
    const top: string[] = [`M0 ${middle - halves[0]}`];
    const bottom: string[] = [];
    halves.forEach((half, index) => {
      const end = (index + 1) * step;
      const next = halves[index + 1];
      if (next === undefined) {
        top.push(`L${WIDTH} ${middle - half} L${WIDTH} ${middle + half}`);
        return;
      }
      const from = end - bend / 2;
      const to = end + bend / 2;
      top.push(`L${from} ${middle - half} C${end} ${middle - half} ${end} ${middle - next} ${to} ${middle - next}`);
      bottom.unshift(`L${to} ${middle + next} C${end} ${middle + next} ${end} ${middle + half} ${from} ${middle + half}`);
    });
    return `${top.join(' ')} ${bottom.join(' ')} L0 ${middle + halves[0]} Z`;
  });
}
