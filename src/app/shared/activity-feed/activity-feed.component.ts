import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Activity } from '../../core/models/activity.model';
import { HelperService } from '../../core/services/helper.service';

@Component({
  selector: 'app-activity-feed',
  imports: [RouterLink, NzIconModule],
  template: `
    <ul>
      @for (item of rows(); track item.id) {
        <li>
          <span [class]="item.tone"><nz-icon [nzType]="item.icon" /></span>
          <div>
            @if (item.candidateId) {
              <a [routerLink]="['/admin/candidates', item.candidateId]">{{ item.text }}</a>
            } @else {
              <p>{{ item.text }}</p>
            }
            <small>{{ item.when }}</small>
          </div>
        </li>
      }
    </ul>
  `,
  styles: `
    ul { display: grid; gap: 14px; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: 32px minmax(0, 1fr); gap: 12px; }
    li > span { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 2px; font-size: 14px; }
    a { color: var(--ink); line-height: 1.35; display: block; }
    a:hover { color: var(--brand); }
    small { color: var(--ink-soft); font-size: 13px; }
    .pass { background: var(--pass-soft); color: var(--pass); }
    .review { background: var(--review-soft); color: var(--review); }
    .reject { background: var(--reject-soft); color: var(--reject); }
    .neutral { background: var(--brand-soft); color: var(--brand); }
  `,
})
export class ActivityFeed {
  private readonly helper = inject(HelperService);
  readonly items = input.required<Activity[]>();
  protected readonly rows = computed(() => this.items().map((item) => ({ ...item, when: this.helper.timeAgo(item.at) })));
}
