import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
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
  protected readonly others = computed(() =>
    this.ranked()
      .filter((candidate) => candidate.stage === 'interview-passed')
      .map((candidate) => ({
        candidate,
        reason: candidate.interview?.risk === 'high'
          ? `Held back: ${candidate.interview.flags.length} cheating flags to review`
          : 'Passed, with a lower score than the shortlist',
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
  protected readonly total = computed(() => this.candidateService.forJob(this.selectedJob()).length);

  protected select(candidate: Candidate): void {
    this.savingId.set(candidate.id);
    this.candidateService.updateStage(candidate.id, 'selected').subscribe(() => {
      this.savingId.set(null);
      this.message.success(`${candidate.name} is selected`);
    });
  }

  protected print(): void {
    window.print();
  }
}
