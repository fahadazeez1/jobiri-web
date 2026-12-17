import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { SavedJobService } from '../../core/services/saved-job.service';
import { JobIcon } from '../../shared/job-icon/job-icon.component';

const MAX_SIMILAR = 3;

@Component({
  selector: 'app-public-job',
  imports: [RouterLink, NzButtonModule, NzIconModule, JobIcon],
  templateUrl: './public-job.component.html',
  styleUrl: './public-job.component.scss',
})
export class PublicJob {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly savedJobService = inject(SavedJobService);
  private readonly helper = inject(HelperService);

  readonly jobId = input.required<string>();

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly saved = computed(() => this.savedJobService.savedIds().includes(this.jobId()));
  protected readonly applicants = computed(() => this.candidateService.forJob(this.jobId()).length);
  protected readonly timing = computed(() => {
    const job = this.job();
    if (!job?.postedOn) {
      return '';
    }
    const posted = `Posted ${this.helper.timeAgo(job.postedOn).toLowerCase()}`;
    const daysLeft = job.closesOn ? -this.helper.daysSince(job.closesOn) : 0;
    return daysLeft > 0 ? `${posted}, closes in ${daysLeft} days` : posted;
  });
  protected readonly steps = computed(() =>
    this.jobService.path(this.jobId()).map((step) => {
      const description = this.jobService.stepDescription(this.jobId(), step);
      return { ...step, description: step.type === 'form' ? `${description}.` : `${description}. Pass mark ${step.passMark} out of 10.` };
    }),
  );

  /** Same team first, then the newest. */
  protected readonly similar = computed(() => {
    const department = this.job()?.department;
    const score = (other: string): number => (other === department ? 1 : 0);
    return this.jobService
      .jobs()
      .filter((job) => job.status === 'live' && job.id !== this.jobId())
      .sort((first, second) => score(second.department) - score(first.department) || (second.postedOn ?? '').localeCompare(first.postedOn ?? ''))
      .slice(0, MAX_SIMILAR);
  });

  protected toggleSaved(): void {
    this.savedJobService.toggle(this.jobId());
  }
}
