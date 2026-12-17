import { Component, computed, inject, model } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { Job } from '../../core/models/job.model';
import { JobService } from '../../core/services/job.service';

@Component({
  selector: 'app-share-job',
  imports: [RouterLink, NzButtonModule, NzIconModule, NzInputModule, NzModalModule],
  template: `
    <nz-modal [nzVisible]="job() !== null" nzTitle="Share this job" [nzFooter]="null" (nzOnCancel)="job.set(null)">
      <ng-container *nzModalContent>
        @if (job(); as current) {
          <p>Anyone with this link can apply for <strong>{{ current.title }}</strong>.</p>
          <div class="link">
            <input nz-input readonly [value]="link()" aria-label="Public job link" />
            <button nz-button nzType="primary" (click)="copy()"><nz-icon nzType="copy" />Copy link</button>
          </div>
          <div class="actions">
            <a nz-button [href]="linkedIn()" target="_blank" rel="noopener"><nz-icon nzType="linkedin" />Share on LinkedIn</a>
            <a nz-button [routerLink]="['/apply', current.id]" target="_blank"><nz-icon nzType="eye" />View as candidate</a>
          </div>
          <p class="muted small note">LinkedIn can only show a preview after the site is online. It can't open a localhost link.</p>
        }
      </ng-container>
    </nz-modal>
  `,
  styles: `
    .link { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; margin: 14px 0; }
    .note { margin-top: 14px; }
  `,
})
export class ShareJob {
  private readonly message = inject(NzMessageService);
  private readonly jobService = inject(JobService);

  readonly job = model.required<Job | null>();

  protected readonly link = computed(() => this.jobService.publicLink(this.job()?.id ?? ''));
  protected readonly linkedIn = computed(
    () => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(this.link())}`,
  );

  protected copy(): void {
    navigator.clipboard.writeText(this.link()).then(
      () => this.message.success('Link copied'),
      () => this.message.error('Could not copy. Select the link and copy it yourself.'),
    );
  }
}
