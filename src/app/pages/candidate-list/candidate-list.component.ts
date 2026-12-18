import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSliderModule } from 'ng-zorro-antd/slider';
import { NzTableModule } from 'ng-zorro-antd/table';
import { debounceTime } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Candidate, CandidateStage, TEST_STAGES } from '../../core/models/candidate.model';
import { LookupItem } from '../../core/models/lookup-item.model';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { FlowTrack } from '../../shared/flow-track/flow-track.component';
import { MessageDialog } from '../../shared/message-dialog/message-dialog.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';
import { StageTag } from '../../shared/stage-tag/stage-tag.component';

type SortKey = 'best' | 'recent' | 'match' | 'salary';

interface Filters {
  skills: string[];
  cities: string[];
  notice: string[];
  sources: string[];
  years: [number, number];
  minTest: number;
}

const MAX_YEARS = 5;
const NO_FILTERS: Filters = { skills: [], cities: [], notice: [], sources: [], years: [0, MAX_YEARS], minTest: 0 };
const NO_SALARY = 999;

const SORTS: Record<SortKey, (first: Candidate, second: Candidate) => number> = {
  best: (first, second) => (second.interview?.overall ?? 0) - (first.interview?.overall ?? 0) || (second.testScore ?? 0) - (first.testScore ?? 0),
  recent: (first, second) => second.appliedOn.localeCompare(first.appliedOn),
  match: (first, second) => (second.resumeMatch ?? 0) - (first.resumeMatch ?? 0),
  salary: (first, second) => (first.expectedCtc ?? NO_SALARY) - (second.expectedCtc ?? NO_SALARY),
};

@Component({
  selector: 'app-candidate-list',
  imports: [
    DatePipe, FormsModule, RouterLink, NzButtonModule, NzCheckboxModule, NzDropdownModule, NzIconModule, NzInputModule,
    NzPaginationModule, NzSelectModule, NzSliderModule, NzTableModule, Avatar, FlowTrack, MessageDialog, ScoreBadge, StageTag,
  ],
  templateUrl: './candidate-list.component.html',
  styleUrl: './candidate-list.component.scss',
})
export class CandidateList {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly lookup = inject(MasterLookupService);
  private readonly message = inject(NzMessageService);
  protected readonly helper = inject(HelperService);

  readonly job = input<string>();
  readonly stage = input<string>();

  protected readonly jobOptions = this.jobService.jobOptionsWithAll;
  protected readonly skillOptions = this.lookup.getLookup('skill');
  protected readonly cityOptions = this.lookup.getLookup('city');
  protected readonly noticeOptions = this.lookup.getLookup('noticePeriod');
  protected readonly sourceOptions = this.lookup.getLookup('source');
  protected readonly maxTagCount = ConstantExtension.MAX_TAG_COUNT;
  protected readonly maxYears = MAX_YEARS;
  protected readonly sortOptions: { label: string; value: SortKey }[] = [
    { label: 'Best scores first', value: 'best' },
    { label: 'Newest first', value: 'recent' },
    { label: 'Best resume match', value: 'match' },
    { label: 'Lowest expected salary', value: 'salary' },
  ];
  protected readonly moves: { label: string; value: CandidateStage }[] = [
    { label: 'Shortlisted', value: 'shortlisted' },
    { label: 'Invited to interview', value: 'interview-invited' },
    { label: 'Not selected', value: 'not-selected' },
  ];
  private readonly stageLabels: LookupItem[] = [
    { label: 'Everyone', value: ConstantExtension.ALL },
    { label: 'Taking the tests', value: 'test-invited' },
    { label: 'Invited', value: 'interview-invited' },
    { label: 'Passed interview', value: 'interview-passed' },
    { label: 'Shortlisted', value: 'shortlisted' },
    { label: 'Selected', value: 'selected' },
    { label: 'Did not pass interview', value: 'interview-failed' },
    { label: 'Did not pass coding', value: 'coding-failed' },
    { label: 'Did not pass test', value: 'assessment-failed' },
    { label: 'Resume did not match', value: 'resume-failed' },
    { label: 'Did not qualify', value: 'form-failed' },
    { label: 'Not selected', value: 'not-selected' },
  ];

  protected readonly selectedJob = linkedSignal(() => this.job() ?? ConstantExtension.ALL);
  protected readonly selectedStage = linkedSignal(() => this.stage() ?? ConstantExtension.ALL);
  protected readonly filters = signal<Filters>(NO_FILTERS);
  protected readonly sort = signal<SortKey>('best');
  protected readonly view = signal<'cards' | 'table'>('cards');
  protected readonly filtersOpen = signal(false);
  protected readonly search = signal('');
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(ConstantExtension.SEARCH_DEBOUNCE_MS)),
    { initialValue: '' },
  );

  /** One job is chosen, so a job column would repeat itself. */
  protected readonly showJob = computed(() => this.selectedJob() === ConstantExtension.ALL);

  protected readonly filterCount = computed(() => {
    const { skills, cities, notice, sources, years, minTest } = this.filters();
    const lists = [skills, cities, notice, sources].filter((list) => list.length).length;
    return lists + (years[0] > 0 || years[1] < MAX_YEARS ? 1 : 0) + (minTest > 0 ? 1 : 0);
  });

  /** Everything except the stage, so each stage tab can show its own count. */
  private readonly matches = computed(() => {
    const term = this.debouncedSearch().trim().toLowerCase();
    const { skills, cities, notice, sources, years, minTest } = this.filters();
    return this.candidateService.forJob(this.selectedJob()).filter(
      (person) =>
        (person.testScore ?? 0) >= minTest &&
        person.experienceYears >= years[0] &&
        person.experienceYears <= years[1] &&
        (!cities.length || cities.includes(person.city)) &&
        (!notice.length || notice.includes(person.noticePeriod)) &&
        (!sources.length || sources.includes(person.source)) &&
        skills.every((skill) => person.skills.includes(skill)) &&
        (!term || `${person.name} ${person.email} ${person.currentRole} ${person.skills.join(' ')}`.toLowerCase().includes(term)),
    );
  });

  protected readonly stageTabs = computed(() => {
    const counts = new Map<string, number>();
    this.matches().forEach(({ stage }) => counts.set(stage, (counts.get(stage) ?? 0) + 1));
    return this.stageLabels
      .map((item) => ({ ...item, count: item.value === ConstantExtension.ALL ? this.matches().length : (counts.get(item.value) ?? 0) }))
      .filter((item) => item.count > 0 || item.value === this.selectedStage());
  });

  protected readonly found = computed(() => {
    const stage = this.selectedStage();
    const rows = stage === ConstantExtension.ALL ? this.matches() : this.matches().filter((person) => person.stage === stage);
    return [...rows].sort(SORTS[this.sort()]);
  });

  protected readonly pageSize = ConstantExtension.CARD_PAGE_SIZE;
  /** Goes back to page 1 whenever the results change. */
  protected readonly page = linkedSignal({ source: () => this.resultKey(), computation: () => 1 });
  private readonly resultKey = computed(() =>
    JSON.stringify([this.selectedJob(), this.selectedStage(), this.filters(), this.sort(), this.debouncedSearch()]),
  );

  protected readonly rows = computed(() => {
    const jobs = new Map(this.jobService.jobs().map((job) => [job.id, job]));
    const start = (this.page() - 1) * this.pageSize;
    return this.found().slice(start, start + this.pageSize).map((person) => {
      const job = jobs.get(person.jobId);
      const wanted = new Set(job?.skills);
      return {
        person,
        jobTitle: job?.title ?? '',
        skills: person.skills.map((name) => ({ name, match: wanted.has(name) })),
        applied: this.helper.timeAgo(person.appliedOn),
        years: this.helper.formatYears(person.experienceYears),
        salary: person.expectedCtc === null ? null : `Expects ${this.helper.formatLakh(person.expectedCtc)}`,
        canShortlist: person.stage === 'interview-passed',
      };
    });
  });

  protected readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly messaging = signal<Candidate[]>([]);
  protected readonly pageSelected = computed(() => this.rows().length > 0 && this.rows().every((row) => this.selectedIds().has(row.person.id)));

  protected change(changes: Partial<Filters>): void {
    this.filters.update((filters) => ({ ...filters, ...changes }));
  }

  protected clear(): void {
    this.filters.set(NO_FILTERS);
    this.search.set('');
  }

  protected toggle(ids: string[], selected: boolean): void {
    this.selectedIds.update((current) => {
      const next = new Set(current);
      ids.forEach((id) => (selected ? next.add(id) : next.delete(id)));
      return next;
    });
  }

  protected togglePage(selected: boolean): void {
    this.toggle(this.rows().map((row) => row.person.id), selected);
  }

  protected clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  protected shortlist(person: Candidate): void {
    this.candidateService.moveStage([person.id], 'shortlisted').subscribe(() => this.message.success(`${person.name} is on the shortlist`));
  }

  protected moveSelected(stage: CandidateStage): void {
    const people = this.selectedPeople();
    const ready = people.filter((person) => {
      if (stage === 'shortlisted') {
        return this.candidateService.canShortlist(person);
      }
      return stage !== 'interview-invited' || !TEST_STAGES.has(person.stage);
    });
    const skipped = people.length - ready.length;
    if (ready.length) {
      this.candidateService
        .moveStage(ready.map((person) => person.id), stage)
        .subscribe(() => this.message.success(`${ready.length} ${ready.length === 1 ? 'person' : 'people'} moved`));
    }
    if (skipped) {
      this.message.warning(stage === 'shortlisted'
          ? `${skipped} skipped. They have not taken the AI interview yet.`
          : `${skipped} skipped. They have not passed the tests.`);
    }
    this.clearSelection();
  }

  protected messageSelected(): void {
    this.messaging.set(this.selectedPeople());
  }

  private selectedPeople(): Candidate[] {
    return this.candidateService.candidates().filter((person) => this.selectedIds().has(person.id));
  }
}
