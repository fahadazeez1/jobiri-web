import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { ActivityService } from './activity.service';
import { ApplicationService } from './application.service';
import { CandidateService } from './candidate.service';
import { ContentService } from './content.service';
import { JobService } from './job.service';
import { MeetingService } from './meeting.service';
import { MessageService } from './message.service';
import { NoteService } from './note.service';

/** Loads what each part of the site needs. Candidates never download other people's data. */
@Injectable({ providedIn: 'root' })
export class PageDataService {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly contentService = inject(ContentService);
  private readonly activityService = inject(ActivityService);
  private readonly messageService = inject(MessageService);
  private readonly meetingService = inject(MeetingService);
  private readonly noteService = inject(NoteService);
  private readonly applicationService = inject(ApplicationService);

  loadAdmin(): Observable<boolean> {
    return this.open([
      this.jobService.load(), this.contentService.load(), this.candidateService.load(), this.activityService.load(),
      this.messageService.load(), this.meetingService.load(), this.noteService.load(),
    ]);
  }

  loadJobBoard(): Observable<boolean> {
    return this.open([this.jobService.loadPublic(), this.contentService.loadLookups()]);
  }

  loadApplication(jobId: string): Observable<boolean> {
    return this.open([
      this.jobService.loadPublic(jobId), this.contentService.loadLookups(),
      this.candidateService.loadOne(this.applicationService.draft().candidateId),
    ]);
  }

  /** New applicants and results. Leaves jobs alone, because HR may be editing one. */
  refreshPeople(): void {
    forkJoin([this.candidateService.load(), this.activityService.load()]).pipe(catchError(() => of(null))).subscribe();
  }

  private open(requests: Observable<unknown>[]): Observable<boolean> {
    return forkJoin(requests).pipe(map(() => true), catchError(() => of(true)));
  }
}
