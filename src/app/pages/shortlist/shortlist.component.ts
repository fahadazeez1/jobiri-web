import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize, forkJoin, switchMap } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Candidate } from '../../core/models/candidate.model';
import { CandidateService } from '../../core/services/candidate.service';
import { JobService } from '../../core/services/job.service';
import { HelperService } from '../../core/services/helper.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { ScheduleInterview } from '../../shared/schedule-interview/schedule-interview.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';
import { StageTag } from '../../shared/stage-tag/stage-tag.component';

@Component({
  selector: 'app-shortlist',
  imports: [FormsModule, RouterLink, NzButtonModule, NzIconModule, NzSelectModule, Avatar, DotLoader, ScheduleInterview, ScoreBadge, StageTag],
  templateUrl: './shortlist.component.html',
  styleUrl: './shortlist.component.scss',
})
export class Shortlist {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly message = inject(NzMessageService);

  protected readonly helper = inject(HelperService);
  protected readonly scheduling = signal<Candidate | null>(null);

  readonly job = input<string>();

  protected readonly selectedJob = linkedSignal(() => this.job() ?? ConstantExtension.DEFAULT_JOB_ID);
  protected readonly jobs = this.jobService.jobOptions;
  protected readonly savingId = signal<string | null>(null);

  private readonly ranked = computed(() => this.candidateService.ranked(this.selectedJob()));
  protected readonly shortlisted = computed(() => this.ranked().filter((candidate) => candidate.stage !== 'interview-passed'));
  private readonly lowestChosen = computed(() => Math.min(...this.shortlisted().map((candidate) => candidate.interview?.overall ?? 0)));
  protected readonly others = computed(() =>
    this.ranked()
      .filter((candidate) => candidate.stage === 'interview-passed')
      .map((candidate) => ({
        candidate,
        reason: candidate.interview?.risk === 'high'
          ? `Held back: ${candidate.interview.flags.length} cheating flags to review`
          : (candidate.interview?.overall ?? 0) > this.lowestChosen()
            ? 'Scored higher than someone on the shortlist. Please compare them'
            : 'Passed the AI interview',
      })),
  );
  protected readonly skillRows = computed(() => {
    const people = this.shortlisted();
    return (people[0]?.interview?.ratings ?? []).map((rating) => ({
      name: rating.name,
      scores: people.map((person) => ({
        id: person.id,
        score: person.interview?.ratings.find((item) => item.skillId === rating.skillId)?.score ?? 0,
      })),
    }));
  });
  /** What HR is waiting for, or when the suggestion was made. */
  protected readonly plan = computed(() => {
    const job = this.jobService.findJob(this.selectedJob());
    if (!job || job.status === 'draft' || !this.jobService.hasStep(job.id, 'ai-interview')) {
      return null;
    }
    if (job.suggestedAt) {
      return { text: `I made my suggestion on ${this.helper.formatWhen(new Date(job.suggestedAt))}. You decide who is selected.`, canSuggest: false, missing: false };
    }
    if (!job.suggestAfter) {
      return { text: 'You have not said when you want my suggestion.', canSuggest: true, missing: true };
    }
    const done = this.candidateService.forJob(job.id).filter((candidate) => candidate.interview).length;
    const left = job.suggestAfter - done;
    const text = left > 0
      ? `${done} of ${job.suggestAfter} people have finished the AI interview. I will suggest the top ${job.shortlistSize} after ${left} more.`
      : 'Enough people have finished, but no one new can be suggested yet. I will try again after the next interview.';
    return { text, canSuggest: true, missing: false };
  });
  protected readonly suggesting = signal(false);
  protected readonly total = computed(() => this.candidateService.forJob(this.selectedJob()).length);

  protected select(candidate: Candidate): void {
    this.savingId.set(candidate.id);
    this.candidateService.moveStage([candidate.id], 'selected').pipe(finalize(() => this.savingId.set(null))).subscribe(() => {
      this.message.success(`${candidate.name} is selected`);
    });
  }

  protected suggestNow(): void {
    this.suggesting.set(true);
    this.jobService.suggestNow(this.selectedJob())
      .pipe(switchMap(() => forkJoin([this.jobService.load(), this.candidateService.load()])), finalize(() => this.suggesting.set(false)))
      .subscribe(() => this.message.success('My suggestion is on the shortlist'));
  }

  protected print(): void {
    window.print();
  }
}
