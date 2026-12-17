import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { debounceTime } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Job, JobStatus } from '../../core/models/job.model';
import { CandidateService } from '../../core/services/candidate.service';
import { DemoStoreService } from '../../core/services/demo-store.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { JobIcon } from '../../shared/job-icon/job-icon.component';
import { ShareJob } from '../../shared/share-job/share-job.component';

const STATUS_LABELS: Record<JobStatus, string> = { live: 'Live', draft: 'Draft', closed: 'Closed' };

@Component({
  selector: 'app-job-list',
  imports: [
    FormsModule, RouterLink, NzButtonModule, NzDropdownModule, NzIconModule, NzInputModule, NzPopconfirmModule, JobIcon, ShareJob,
  ],
  templateUrl: './job-list.component.html',
  styleUrl: './job-list.component.scss',
})
export class JobList {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly helper = inject(HelperService);
  private readonly store = inject(DemoStoreService);
  private readonly message = inject(NzMessageService);

  protected readonly sharing = signal<Job | null>(null);
  protected readonly status = signal<JobStatus | 'all'>('all');
  protected readonly search = signal('');
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(ConstantExtension.SEARCH_DEBOUNCE_MS)),
    { initialValue: '' },
  );

  protected readonly tabs = computed(() => {
    const jobs = this.jobService.jobs();
    const countOf = (status: JobStatus): number => jobs.filter((job) => job.status === status).length;
    return [
      { value: 'all' as const, label: 'All', count: jobs.length },
      ...(['live', 'draft', 'closed'] as const).map((value) => ({ value, label: STATUS_LABELS[value], count: countOf(value) })),
    ];
  });

  protected readonly rows = computed(() => {
    const term = this.debouncedSearch().trim().toLowerCase();
    return this.jobService
      .jobs()
      .filter((job) => this.status() === 'all' || job.status === this.status())
      .filter((job) => `${job.title} ${job.department} ${job.location}`.toLowerCase().includes(term))
      .map((job) => {
        const counts = this.candidateService.stageCounts(job.id);
        return {
          job,
          stages: [
            { label: 'Applied', count: counts[0].count },
            { label: 'Passed test', count: counts[1].count },
            { label: 'Interviewed', count: counts[2].count },
            { label: 'Shortlisted', count: counts[4].count },
          ],
          statusLabel: STATUS_LABELS[job.status],
          timing: this.timing(job),
          hasTest: job.steps.some((step) => step.type === 'assessment'),
          hasInterview: job.steps.some((step) => step.type === 'ai-interview'),
        };
      });
  });

  protected setStatus(job: Job, status: JobStatus): void {
    this.jobService.setStatus(job.id, status);
    this.message.success(status === 'closed' ? `${job.title} is closed to new applicants` : `${job.title} is live again`);
  }

  protected reset(): void {
    this.store.reset();
  }

  private timing(job: Job): string {
    if (!job.postedOn) {
      return 'Not visible to candidates yet';
    }
    const posted = `Posted ${this.helper.timeAgo(job.postedOn).toLowerCase()}`;
    if (!job.closesOn || job.status === 'closed') {
      return posted;
    }
    const daysLeft = -this.helper.daysSince(job.closesOn);
    return daysLeft > 0 ? `${posted}, ${daysLeft} days left` : `${posted}, closes today`;
  }
}
