import { Component, computed, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ResumeReport } from '../../core/models/resume-report.model';

/** Shows why a resume got its score. Used by HR, by the candidate, and while HR sets the step up. */
@Component({
  selector: 'app-resume-result',
  imports: [NzIconModule],
  template: `
    @for (group of groups(); track group.title) {
      <h3>{{ group.title }}</h3>
      <ul class="chips">
        @for (item of group.items; track item.name) {
          <li class="chip" [class.good]="item.found" [class.alert]="!item.found">
            <nz-icon [nzType]="item.found ? 'check' : 'close'" /> {{ item.name }}<span class="sr">{{ item.found ? ', found' : ', not found' }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    h3 { margin: 16px 0 8px; font-size: 14px; }
    h3:first-child { margin-top: 0; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `,
})
export class ResumeResult {
  readonly report = input.required<ResumeReport>();

  protected readonly groups = computed(() => {
    const { mainFound, mainMissing, goodFound, goodMissing, years, minYears } = this.report();
    const toItems = (found: string[], missing: string[]) => [
      ...found.map((name) => ({ name, found: true })),
      ...missing.map((name) => ({ name, found: false })),
    ];
    const written = years === null ? 'No years written' : `${years} ${years === 1 ? 'year' : 'years'} written`;
    const groups = [
      { title: 'Main skills', items: toItems(mainFound, mainMissing) },
      { title: 'Good to have', items: toItems(goodFound, goodMissing) },
      { title: 'Experience', items: minYears ? [{ name: `${written}, ${minYears} or more asked`, found: (years ?? 0) >= minYears }] : [] },
    ];
    return groups.filter((group) => group.items.length);
  });
}
