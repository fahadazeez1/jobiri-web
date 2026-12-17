import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { firstValueFrom, interval } from 'rxjs';
import { Candidate, CandidateStage, TEST_STAGES } from '../../core/models/candidate.model';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { NoteService } from '../../core/services/note.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { CodingReport } from '../../shared/coding-report/coding-report.component';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { FlowTrack } from '../../shared/flow-track/flow-track.component';
import { ResumeResult } from '../../shared/resume-result/resume-result.component';
import { ScheduleInterview } from '../../shared/schedule-interview/schedule-interview.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';
import { StageTag } from '../../shared/stage-tag/stage-tag.component';

interface Recommendation {
  tone: 'pass' | 'review' | 'reject';
  title: string;
  text: string;
}

@Component({
  selector: 'app-candidate-report',
  imports: [
    DatePipe, FormsModule, RouterLink, NzButtonModule, NzIconModule, NzInputModule, NzModalModule, NzTabsModule, Avatar, CodingReport, ResumeResult, DotLoader,
    FlowTrack, ScheduleInterview, ScoreBadge, StageTag,
  ],
  templateUrl: './candidate-report.component.html',
  styleUrl: './candidate-report.component.scss',
})
export class CandidateReport {
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly message = inject(NzMessageService);
  private readonly modal = inject(NzModalService);
  private readonly noteService = inject(NoteService);
  protected readonly helper = inject(HelperService);

  readonly candidateId = input.required<string>();

  protected readonly candidate = computed(() => this.candidateService.findCandidate(this.candidateId()));
  protected readonly job = computed(() => this.jobService.findJob(this.candidate()?.jobId ?? ''));
  protected readonly testPassMark = computed(() => this.jobService.passMark(this.candidate()?.jobId ?? '', 'assessment'));
  protected readonly saving = signal(false);
  protected readonly scheduling = signal<Candidate | null>(null);

  protected readonly skills = computed(() => {
    const wanted = new Set(this.job()?.skills);
    return (this.candidate()?.skills ?? []).map((name) => ({ name, match: wanted.has(name) }));
  });

  protected readonly note = signal('');
  protected readonly notes = computed(() =>
    this.noteService.forCandidate(this.candidateId()).map((note) => ({ ...note, when: this.helper.timeAgo(note.at) })),
  );
  protected readonly notesTitle = computed(() => (this.notes().length ? `Team notes (${this.notes().length})` : 'Team notes'));

  protected readonly playing = signal(false);
  protected readonly position = signal(0);
  protected readonly progress = computed(() => {
    const total = this.candidate()?.interview?.durationSeconds ?? 1;
    return (this.position() / total) * 100;
  });
  protected readonly currentAnswer = computed(() => {
    const answers = this.candidate()?.interview?.answers ?? [];
    return answers.filter((answer) => answer.startsAt <= this.position()).length - 1;
  });

  protected readonly resumePassMark = computed(() => this.jobService.passMark(this.candidate()?.jobId ?? '', 'resume-match'));
  private readonly canShortlist = computed(() => {
    const candidate = this.candidate();
    return !!candidate && this.candidateService.canShortlist(candidate);
  });
  private readonly now = toSignal(interval(1000));
  /** True until the link to their next step has been sent. */
  protected readonly linkWaiting = computed(() => {
    this.now();
    return new Date(this.candidate()?.nextInvite?.sendAt ?? 0).getTime() > Date.now();
  });

  protected readonly recommendation = computed<Recommendation | null>(() => {
    const candidate = this.candidate();
    if (!candidate) {
      return null;
    }
    const { coding, interview, resumeReport, stage, testScore } = candidate;
    if (stage === 'selected') {
      return { tone: 'pass', title: 'You selected this candidate', text: 'In the real product, they would get an email now.' };
    }
    if (stage === 'not-selected') {
      return { tone: 'reject', title: 'You did not select this candidate', text: 'In the real product, they would get an email now.' };
    }
    if (!interview) {
      if (stage === 'form-failed') {
        return { tone: 'reject', title: 'Does not meet a must-have', text: 'An answer in the form did not match what you asked for. The next step did not open.' };
      }
      if (stage === 'resume-failed') {
        return { tone: 'reject', title: 'Resume did not reach the pass mark', text: `Scored ${resumeReport?.score ?? 0} for the resume. The pass mark is ${this.resumePassMark()}. The next step did not open.` };
      }
      if (stage === 'assessment-failed') {
        return { tone: 'reject', title: 'Did not reach the pass mark', text: `Scored ${testScore} in the test. The pass mark is ${this.testPassMark()}. The next step did not open.` };
      }
      if (stage === 'coding-failed') {
        return { tone: 'reject', title: 'Did not reach the coding pass mark', text: `Scored ${coding?.score} in the coding test. The pass mark is ${this.jobService.passMark(candidate.jobId, 'coding-test')}. The next step did not open.` };
      }
      const invite = candidate.nextInvite;
      if (invite) {
        const when = this.helper.formatWhen(invite.sendAt);
        return this.linkWaiting()
          ? { tone: 'review', title: `Passed. Next is ${invite.stepName}`, text: `Their link goes out on ${when}. The step stays closed until then.` }
          : { tone: 'review', title: `Waiting for them to take ${invite.stepName}`, text: `Their link was sent on ${when}.` };
      }
      if (stage === 'interview-invited' && this.canShortlist()) {
        return { tone: 'review', title: 'Waiting for your decision', text: 'Passed every step in this flow.' };
      }
      return stage === 'test-invited'
        ? { tone: 'review', title: 'Still taking the tests', text: 'Passed every step so far. The next one is open for them.' }
        : { tone: 'review', title: 'Waiting for the AI interview', text: 'Invited by email. No interview has been taken yet.' };
    }
    if (stage === 'shortlisted') {
      return { tone: 'pass', title: 'On your shortlist', text: interview.summary };
    }
    if (interview.risk === 'high') {
      return { tone: 'review', title: 'Good score, but check the recording first', text: `The interview has ${interview.flags.length} cheating flags. Listen to those moments before you decide.` };
    }
    if (stage === 'interview-failed') {
      return { tone: 'reject', title: 'Not recommended', text: interview.summary };
    }
    return { tone: 'pass', title: 'Recommended for the shortlist', text: interview.summary };
  });

  protected readonly canAdvance = computed(() => {
    const stage = this.candidate()?.stage;
    return (this.needsException() && stage !== 'test-invited') || stage === 'interview-failed' || stage === 'interview-passed' || stage === 'not-selected' ||
      (stage === 'interview-invited' && this.canShortlist());
  });
  protected readonly flagCount = computed(() => {
    const candidate = this.candidate();
    return (candidate?.testFlags.length ?? 0) + (candidate?.interview?.flags.length ?? 0);
  });
  protected readonly hasCoding = computed(() => this.jobService.hasStep(this.candidate()?.jobId ?? '', 'coding-test'));
  protected readonly needsException = computed(() => {
    const stage = this.candidate()?.stage;
    return !!stage && TEST_STAGES.has(stage);
  });
  protected readonly advanceLabel = computed(() => {
    if (this.needsException()) {
      return 'Make an exception';
    }
    return this.nextStage() === 'shortlisted' ? 'Add to shortlist' : 'Invite to interview';
  });
  protected readonly nextStage = computed<CandidateStage>(() =>
    this.canShortlist() ? 'shortlisted' : 'interview-invited',
  );

  constructor() {
    const timer = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected sendLinkNow(candidate: Candidate): void {
    this.candidateService.sendInviteNow(candidate.id);
    this.message.success(`The link was sent to ${candidate.name}`);
  }

  protected jumpTo(seconds: number): void {
    this.position.set(seconds);
    this.playing.set(true);
  }

  /** Below a pass mark nothing opens by itself, so HR has to say yes to an exception. */
  protected confirmAdvance(candidate: Candidate): void {
    if (!this.needsException()) {
      this.advance(candidate);
      return;
    }
    this.modal.confirm({
      nzTitle: `Make an exception for ${candidate.name}?`,
      nzContent: `${this.recommendation()?.title}. This skips the remaining tests and opens the interview for them.`,
      nzOkText: 'Invite anyway',
      nzOnOk: () => this.advance(candidate),
    });
  }

  private advance(candidate: Candidate): void {
    const stage = this.nextStage();
    this.saving.set(true);
    this.candidateService.updateStage(candidate.id, stage).subscribe(() => {
      this.saving.set(false);
      this.message.success(stage === 'shortlisted' ? `${candidate.name} is on the shortlist` : `${candidate.name} is invited to interview`);
    });
  }

  protected select(candidate: Candidate): void {
    this.saving.set(true);
    this.candidateService.updateStage(candidate.id, 'selected').subscribe(() => {
      this.saving.set(false);
      this.message.success(`${candidate.name} is selected`);
    });
  }

  protected confirmReject(candidate: Candidate): void {
    this.modal.confirm({
      nzTitle: `Mark ${candidate.name} as not selected?`,
      nzContent: 'In the real product, they will get an email. You can change this later.',
      nzOkText: 'Mark as not selected',
      nzOkDanger: true,
      nzOnOk: () => firstValueFrom(this.candidateService.updateStage(candidate.id, 'not-selected')),
    });
  }

  protected addNote(): void {
    this.noteService.add(this.candidateId(), this.note());
    this.note.set('');
  }

  protected print(): void {
    window.print();
  }

  private tick(): void {
    const total = this.candidate()?.interview?.durationSeconds ?? 0;
    if (!this.playing()) {
      return;
    }
    if (this.position() >= total) {
      this.playing.set(false);
      return;
    }
    this.position.update((seconds) => seconds + 1);
  }
}
