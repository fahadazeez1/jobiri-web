import { Injectable, computed, inject } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';
import { ConstantExtension } from '../constants/constant-extension';
import { MEETINGS } from '../data/mock-activity';
import { MeetingStatus, ScheduledInterview } from '../models/scheduled-interview.model';
import { Candidate } from '../models/candidate.model';
import { CandidateService } from './candidate.service';
import { DemoStoreService } from './demo-store.service';
import { JobService } from './job.service';

export interface MeetingView extends ScheduledInterview {
  candidate: Candidate;
  jobTitle: string;
}

/** Interviews with people from the team. Replace each method body with an HttpClient call later. */
@Injectable({ providedIn: 'root' })
export class MeetingService {
  private readonly state = inject(DemoStoreService).savedSignal<ScheduledInterview[]>('meetings', MEETINGS);
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  readonly meetings = this.state.asReadonly();

  /** Active meetings with the person and job filled in, earliest first. */
  readonly views = computed<MeetingView[]>(() => {
    const people = new Map(this.candidateService.candidates().map((candidate) => [candidate.id, candidate]));
    const titles = new Map(this.jobService.jobs().map((job) => [job.id, job.title]));
    return this.state()
      .flatMap((meeting) => {
        const candidate = people.get(meeting.candidateId);
        return candidate && meeting.status !== 'cancelled' ? [{ ...meeting, candidate, jobTitle: titles.get(candidate.jobId) ?? '' }] : [];
      })
      .sort((first, second) => `${first.date}${first.time}`.localeCompare(`${second.date}${second.time}`));
  });

  onDate(date: string): ScheduledInterview[] {
    return this.state()
      .filter((meeting) => meeting.date === date && meeting.status !== 'cancelled')
      .sort((first, second) => first.time.localeCompare(second.time));
  }

  /** True when the interviewer already has a meeting at that time. */
  isBusy(interviewer: string, date: string, time: string): boolean {
    return this.onDate(date).some((meeting) => meeting.interviewer === interviewer && meeting.time === time);
  }

  schedule(details: Omit<ScheduledInterview, 'id' | 'status'>): Observable<ScheduledInterview> {
    const meeting: ScheduledInterview = { ...details, id: `m${Date.now()}`, status: 'upcoming' };
    return of(meeting).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.state.update((meetings) => [...meetings, meeting])),
    );
  }

  setStatus(meetingId: string, status: MeetingStatus): void {
    this.state.update((meetings) => meetings.map((meeting) => (meeting.id === meetingId ? { ...meeting, status } : meeting)));
  }
}
