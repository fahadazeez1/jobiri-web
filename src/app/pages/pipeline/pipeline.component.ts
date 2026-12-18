import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Candidate, CandidateStage, TEST_STAGES } from '../../core/models/candidate.model';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { ScheduleInterview } from '../../shared/schedule-interview/schedule-interview.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';

interface BoardColumn {
  /** Dropping a card here gives it this stage. */
  stage: CandidateStage;
  title: string;
  hint: string;
  includes: CandidateStage[];
}

const COLUMNS: BoardColumn[] = [
  { stage: 'test-invited', title: 'Taking the tests', hint: 'Passed each step so far', includes: ['test-invited'] },
  { stage: 'interview-invited', title: 'Invited to interview', hint: 'Ready for the AI interview', includes: ['interview-invited'] },
  { stage: 'interview-passed', title: 'Passed interview', hint: 'Ready for you to review', includes: ['interview-passed'] },
  { stage: 'shortlisted', title: 'Shortlisted', hint: 'Meeting the team', includes: ['shortlisted'] },
  { stage: 'selected', title: 'Selected', hint: 'Offer sent', includes: ['selected'] },
  { stage: 'not-selected', title: 'Not moving forward', hint: 'Best scores first', includes: ['not-selected', 'interview-failed', 'coding-failed', 'assessment-failed', 'resume-failed', 'form-failed'] },
];
const NEEDS_INTERVIEW: ReadonlySet<CandidateStage> = new Set(['interview-passed', 'shortlisted', 'selected']);
const STAGE_NOTES: Partial<Record<CandidateStage, string>> = {
  'form-failed': 'Missed a must-have',
  'resume-failed': 'Resume did not match',
  'assessment-failed': 'Below test pass mark',
  'coding-failed': 'Below coding pass mark',
  'interview-failed': 'Low interview score',
  'not-selected': 'Your team said no',
};

@Component({
  selector: 'app-pipeline',
  imports: [
    CdkDrag, CdkDropList, CdkDropListGroup, FormsModule, RouterLink, NzButtonModule, NzDropdownModule, NzIconModule,
    NzSelectModule, Avatar, ScheduleInterview, ScoreBadge,
  ],
  templateUrl: './pipeline.component.html',
  styleUrl: './pipeline.component.scss',
})
export class Pipeline {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly message = inject(NzMessageService);
  private readonly helper = inject(HelperService);

  readonly job = input<string>();

  protected readonly selectedJob = linkedSignal(() => this.job() ?? ConstantExtension.ALL);
  protected readonly jobOptions = this.jobService.jobOptionsWithAll;
  protected readonly scheduling = signal<Candidate | null>(null);
  protected readonly targets = COLUMNS.filter(({ stage }) => stage !== 'test-invited').map(({ stage, title }) => ({ stage, title }));
  private readonly visible = signal<Partial<Record<CandidateStage, number>>>({});

  protected readonly columns = computed(() => {
    const titles = new Map(this.jobService.jobs().map((job) => [job.id, job.title]));
    const showJob = this.selectedJob() === ConstantExtension.ALL;
    const people = this.candidateService.forJob(this.selectedJob());
    return COLUMNS.map((column) => {
      const all = people.filter((person) => column.includes.includes(person.stage)).sort((first, second) => this.strength(second) - this.strength(first));
      const limit = this.visible()[column.stage] ?? ConstantExtension.BOARD_PAGE_SIZE;
      return {
        ...column,
        count: all.length,
        hidden: Math.max(all.length - limit, 0),
        cards: all.slice(0, limit).map((person) => ({
          person,
          line: showJob ? (titles.get(person.jobId) ?? '') : person.currentRole || 'New applicant',
          facts: [this.helper.formatYears(person.experienceYears), person.city].filter(Boolean).join(', '),
          notice: person.noticePeriod === 'Immediate' ? 'Can join now' : person.noticePeriod && `${person.noticePeriod} notice`,
          note: STAGE_NOTES[person.stage] ?? '',
          risky: person.interview?.risk === 'high',
        })),
      };
    });
  });

  protected drop(event: CdkDragDrop<CandidateStage, CandidateStage, Candidate>): void {
    if (event.previousContainer !== event.container) {
      this.move(event.item.data, event.container.data);
    }
  }

  protected move(person: Candidate, stage: CandidateStage): void {
    if (stage === 'test-invited') {
      this.message.warning('People join this column by themselves when they pass a step');
      return;
    }
    if (stage === 'interview-invited' && TEST_STAGES.has(person.stage)) {
      this.message.warning(`${person.name} has not passed the tests. To make an exception, open their report`);
      return;
    }
    if (NEEDS_INTERVIEW.has(stage) && !this.candidateService.canShortlist(person)) {
      this.message.warning(`${person.name} has not taken the AI interview yet`);
      return;
    }
    const title = COLUMNS.find((column) => column.stage === stage)?.title;
    this.candidateService.moveStage([person.id], stage).subscribe(() => this.message.success(`${person.name} moved to ${title}`));
  }

  protected showMore(stage: CandidateStage): void {
    this.visible.update((limits) => ({
      ...limits,
      [stage]: (limits[stage] ?? ConstantExtension.BOARD_PAGE_SIZE) + ConstantExtension.BOARD_PAGE_SIZE,
    }));
  }

  /** Interviewed people come first, then test scores. */
  private strength(person: Candidate): number {
    return (person.interview?.overall ?? 0) * ConstantExtension.MAX_SCORE + (person.testScore ?? 0);
  }
}
