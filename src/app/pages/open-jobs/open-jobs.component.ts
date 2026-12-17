import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { debounceTime } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Job } from '../../core/models/job.model';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { SavedJobService } from '../../core/services/saved-job.service';
import { JobIcon } from '../../shared/job-icon/job-icon.component';

type FilterKey = 'department' | 'workMode' | 'employmentType' | 'experience';
type JobSort = 'newest' | 'closing' | 'quiet';

interface JobTag {
  label: string;
  tone: 'hot' | 'good' | 'match';
}

const NEW_DAYS = 5;
const CLOSING_DAYS = 5;
const FEW_APPLICANTS = 35;
const FRESHER_LEVEL = '0–1 years';
const NO_PICKS: Record<FilterKey, string[]> = { department: [], workMode: [], employmentType: [], experience: [] };

@Component({
  selector: 'app-open-jobs',
  imports: [FormsModule, RouterLink, NzButtonModule, NzCheckboxModule, NzIconModule, NzInputModule, NzSelectModule, JobIcon],
  templateUrl: './open-jobs.component.html',
  styleUrl: './open-jobs.component.scss',
})
export class OpenJobs {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly savedJobService = inject(SavedJobService);
  private readonly helper = inject(HelperService);
  private readonly lookup = inject(MasterLookupService);

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly popular = ['Java', 'Design', 'Remote', 'Internship', 'Sales'];
  protected readonly sortOptions: { label: string; value: JobSort }[] = [
    { label: 'Newest first', value: 'newest' },
    { label: 'Closing soon', value: 'closing' },
    { label: 'Fewest applicants', value: 'quiet' },
  ];

  protected readonly search = signal('');
  protected readonly picks = signal(NO_PICKS);
  protected readonly savedOnly = signal(false);
  protected readonly sort = signal<JobSort>('newest');
  protected readonly filtersOpen = signal(false);
  protected readonly savedCount = computed(() => this.savedJobService.savedIds().length);
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(ConstantExtension.SEARCH_DEBOUNCE_MS)),
    { initialValue: '' },
  );

  private readonly liveJobs = computed(() => this.jobService.jobs().filter((job) => job.status === 'live'));
  protected readonly liveCount = computed(() => this.liveJobs().length);
  protected readonly openings = computed(() => this.liveJobs().reduce((sum, job) => sum + job.openings, 0));

  /** Only offers choices that have at least one open job. */
  protected readonly filterGroups = computed(() =>
    (
      [['department', 'Team'], ['workMode', 'Where you work'], ['employmentType', 'Type'], ['experience', 'Experience']] as const
    ).map(([key, title]) => {
      const counts = new Map<string, number>();
      this.liveJobs().forEach((job) => counts.set(job[key], (counts.get(job[key]) ?? 0) + 1));
      return {
        key,
        title,
        options: this.lookup.getLookup(key).filter((item) => counts.has(item.value)).map((item) => ({
          ...item, count: counts.get(item.value) ?? 0, picked: this.picks()[key].includes(item.value),
        })),
      };
    }),
  );
  protected readonly filtering = computed(
    () => this.savedOnly() || this.search() !== '' || Object.values(this.picks()).some((values) => values.length > 0),
  );

  protected readonly cards = computed(() => {
    const term = this.debouncedSearch().trim().toLowerCase();
    const picks = this.picks();
    const keys = Object.keys(picks) as FilterKey[];
    const saved = new Set(this.savedJobService.savedIds());
    return this.liveJobs()
      .filter((job) => keys.every((key) => !picks[key].length || picks[key].includes(job[key])))
      .filter((job) => !this.savedOnly() || saved.has(job.id))
      .filter((job) =>
        `${job.title} ${job.department} ${job.location} ${job.workMode} ${job.employmentType} ${job.skills.join(' ')}`.toLowerCase().includes(term),
      )
      .map((job) => {
        const applicants = this.candidateService.forJob(job.id).length;
        return {
          job,
          applicants,
          saved: saved.has(job.id),
          posted: job.postedOn ? this.helper.timeAgo(job.postedOn) : '',
          tags: this.tagsFor(job, applicants),
        };
      })
      .sort((first, second) => {
        if (this.sort() === 'closing') {
          return (first.job.closesOn ?? '9').localeCompare(second.job.closesOn ?? '9');
        }
        return this.sort() === 'quiet' ? first.applicants - second.applicants : (second.job.postedOn ?? '').localeCompare(first.job.postedOn ?? '');
      });
  });

  protected toggle(key: FilterKey, value: string, picked: boolean): void {
    this.picks.update((picks) => ({ ...picks, [key]: picked ? [...picks[key], value] : picks[key].filter((item) => item !== value) }));
  }

  protected clear(): void {
    this.picks.set(NO_PICKS);
    this.search.set('');
    this.savedOnly.set(false);
  }

  protected save(jobId: string): void {
    this.savedJobService.toggle(jobId);
  }

  private tagsFor(job: Job, applicants: number): JobTag[] {
    const tags: JobTag[] = [];
    if (job.postedOn && this.helper.daysSince(job.postedOn) <= NEW_DAYS) {
      tags.push({ label: 'New', tone: 'good' });
    }
    if (job.closesOn && -this.helper.daysSince(job.closesOn) <= CLOSING_DAYS) {
      tags.push({ label: 'Closing soon', tone: 'hot' });
    }
    if (applicants < FEW_APPLICANTS) {
      tags.push({ label: 'Be an early applicant', tone: 'match' });
    }
    if (job.experience === FRESHER_LEVEL) {
      tags.push({ label: 'Freshers welcome', tone: 'match' });
    }
    return tags;
  }
}
