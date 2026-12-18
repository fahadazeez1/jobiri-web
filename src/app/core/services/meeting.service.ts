import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { MeetingStatus, ScheduledInterview } from '../models/scheduled-interview.model';
import { Candidate } from '../models/candidate.model';
import { CandidateService } from './candidate.service';
import { JobService } from './job.service';

export interface MeetingView extends ScheduledInterview {
  candidate: Candidate;
  jobTitle: string;
}

/** Interviews with people from the team. */
@Injectable({ providedIn: 'root' })
export class MeetingService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<ScheduledInterview[]>([]);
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

  load(): Observable<ScheduledInterview[]> {
    return this.http.get<ScheduledInterview[]>('/api/meetings').pipe(tap((meetings) => this.state.set(meetings)));
  }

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
    return this.http
      .post<ScheduledInterview>('/api/meetings', details)
      .pipe(tap((meeting) => this.state.update((meetings) => [...meetings, meeting])));
  }

  setStatus(meetingId: string, status: MeetingStatus): Observable<ScheduledInterview> {
    return this.http
      .put<ScheduledInterview>(`/api/meetings/${meetingId}/status`, { status })
      .pipe(tap((saved) => this.state.update((meetings) => meetings.map((meeting) => (meeting.id === saved.id ? saved : meeting)))));
  }
}
