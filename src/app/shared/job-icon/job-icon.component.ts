import { Component, computed, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';

/** Each department keeps its own icon and colour on every screen. */
const DEPARTMENTS: Record<string, { icon: string; tone: number }> = {
  Engineering: { icon: 'code', tone: 1 },
  Data: { icon: 'bar-chart', tone: 6 },
  Design: { icon: 'highlight', tone: 3 },
  Quality: { icon: 'bug', tone: 5 },
  Sales: { icon: 'rise', tone: 2 },
  Marketing: { icon: 'notification', tone: 5 },
  Support: { icon: 'customer-service', tone: 4 },
  Finance: { icon: 'calculator', tone: 6 },
};
const OTHER = { icon: 'appstore', tone: 1 };

@Component({
  selector: 'app-job-icon',
  imports: [NzIconModule],
  template: `<span [class]="'tone-' + view().tone" [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.46"><nz-icon [nzType]="view().icon" /></span>`,
  styles: `
    :host { display: inline-flex; flex: none; }
    span { display: grid; place-items: center; border-radius: 2px; background: var(--tone-soft); color: var(--tone); }
  `,
})
export class JobIcon {
  readonly department = input.required<string>();
  readonly size = input(46);
  protected readonly view = computed(() => DEPARTMENTS[this.department()] ?? OTHER);
}
