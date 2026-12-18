import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { ConstantExtension } from '../constants/constant-extension';
import { ApplicationDraft } from '../models/application-draft.model';
import { CandidateDetails } from '../models/candidate-details.model';
import { Candidate, CandidateStage, TEST_STAGES } from '../models/candidate.model';
import { CodingResult } from '../models/coding-result.model';
import { FlowStepType } from '../models/flow-step.model';
import { FormAnswer } from '../models/form-answer.model';
import { StageCount } from '../models/stage-count.model';
import { TestAnswer } from '../models/test-answer.model';
import { ActivityService } from './activity.service';
import { SILENT } from './api-error.interceptor';
import { JobService } from './job.service';
import { ResumeMatchService } from './resume-match.service';

const PASSED_INTERVIEW: ReadonlySet<CandidateStage> = new Set(['interview-passed', 'shortlisted', 'selected']);
const SHORTLIST: ReadonlySet<CandidateStage> = new Set(['shortlisted', 'selected']);

/** HR pages load everyone. Candidate pages load only the person who is applying. */
@Injectable({ providedIn: 'root' })
export class CandidateService {
  private readonly http = inject(HttpClient);
  private readonly jobService = inject(JobService);
  private readonly activityService = inject(ActivityService);
  private readonly resumeMatch = inject(ResumeMatchService);
  private readonly candidateList = signal<Candidate[]>([]);

  readonly candidates = this.candidateList.asReadonly();

  load(): Observable<Candidate[]> {
    return this.http.get<Candidate[]>('/api/candidates').pipe(tap((candidates) => this.candidateList.set(candidates)));
  }

  /** Leaves the list empty when this person no longer exists. Then they verify again. */
  loadOne(candidateId: string | null): Observable<Candidate | null> {
    this.candidateList.set([]);
    if (!candidateId) {
      return of(null);
    }
    return this.http.get<Candidate>(`/api/candidates/${candidateId}`, { context: new HttpContext().set(SILENT, true) }).pipe(
      tap((candidate) => this.keep(candidate)),
      catchError(() => of(null)),
    );
  }

  hasApplied(jobId: string, email: string): Observable<boolean> {
    return this.http.post<{ applied: boolean }>(`/api/public/jobs/${jobId}/applied`, { email }).pipe(map(({ applied }) => applied));
  }

  /** Returns the application this person already has, or null for someone new. */
  verify(jobId: string, person: { name: string; email: string; phone: string; code: string }): Observable<Candidate | null> {
    return this.http.post<{ candidate: Candidate | null }>(
      `/api/public/jobs/${jobId}/verify`, person, { context: new HttpContext().set(SILENT, true) },
    ).pipe(
      map(({ candidate }) => candidate),
      tap((candidate) => candidate && this.keep(candidate)),
    );
  }

  /** Pass ConstantExtension.ALL for every job. */
  forJob(jobId: string): Candidate[] {
    const all = this.candidateList();
    return jobId === ConstantExtension.ALL ? all : all.filter((candidate) => candidate.jobId === jobId);
  }

  findCandidate(candidateId: string): Candidate | undefined {
    return this.candidateList().find((candidate) => candidate.id === candidateId);
  }

  stageCounts(jobId: string): StageCount[] {
    const all = this.forJob(jobId);
    const passMarks = new Map(this.jobService.jobs().map((job) => [job.id, this.jobService.passMark(job.id, 'assessment')]));
    const interviewed = all.filter((candidate) => candidate.interview);
    const counts: [string, number][] = [
      ['Applied', all.length],
      ['Passed the tests', all.filter((candidate) => this.clearedTest(candidate, passMarks.get(candidate.jobId) ?? 0)).length],
      ['Interviewed by AI', interviewed.length],
      ['Passed the interview', interviewed.filter((candidate) => PASSED_INTERVIEW.has(candidate.stage)).length],
      ['Shortlisted', all.filter((candidate) => SHORTLIST.has(candidate.stage)).length],
    ];
    return counts.map(([label, count]) => ({ label, count, percent: all.length ? (count / all.length) * 100 : 0 }));
  }

  ranked(jobId: string): Candidate[] {
    return this.forJob(jobId)
      .filter((candidate) => PASSED_INTERVIEW.has(candidate.stage))
      .sort((first, second) => (second.interview?.overall ?? 0) - (first.interview?.overall ?? 0));
  }

  /** Shows the new stage at once, then saves it. If saving fails, the real stages come back. */
  moveStage(candidateIds: string[], stage: CandidateStage): Observable<Candidate[]> {
    const wanted = new Set(candidateIds);
    this.candidateList.update((list) =>
      list.map((candidate) => (wanted.has(candidate.id) ? { ...candidate, stage, movedByAdmin: true, nextInvite: null } : candidate)),
    );
    return this.http.post<Candidate[]>('/api/candidates/stage', { candidateIds, stage }).pipe(
      tap((saved) => {
        this.replace(saved);
        this.activityService.load().subscribe();
      }),
      catchError((error: unknown) => this.load().pipe(switchMap(() => throwError(() => error)))),
    );
  }

  submitForm(draft: ApplicationDraft, formAnswers: FormAnswer[]): Observable<Candidate> {
    return this.sendStep(draft, 'form', { formAnswers });
  }

  submitResume(draft: ApplicationDraft, text: string): Observable<Candidate> {
    return this.sendStep(draft, 'resume-match', { resumeReport: this.resumeMatch.match(text, this.jobService.getResumeSetup(draft.jobId)) });
  }

  submitTest(draft: ApplicationDraft, testScore: number, testAnswers: TestAnswer[]): Observable<Candidate> {
    return this.sendStep(draft, 'assessment', { testScore, testAnswers });
  }

  submitCoding(draft: ApplicationDraft, coding: CodingResult): Observable<Candidate> {
    return this.sendStep(draft, 'coding-test', { coding });
  }

  /** Sends the waiting link now, instead of at the planned time. */
  sendInviteNow(candidateId: string): Observable<Candidate> {
    return this.http.post<Candidate>(`/api/candidates/${candidateId}/invite`, null).pipe(tap((candidate) => this.replace([candidate])));
  }

  /** Some flows have no AI interview. Then passing the tests is enough. */
  canShortlist(candidate: Candidate): boolean {
    return candidate.interview !== null || (!TEST_STAGES.has(candidate.stage) && !this.jobService.hasStep(candidate.jobId, 'ai-interview'));
  }

  /** Has this person sent this step? Each step can be sent once. */
  hasDone(candidate: Candidate, type: FlowStepType): boolean {
    switch (type) {
      case 'form': return candidate.formAnswers.length > 0;
      case 'resume-match': return !!candidate.resumeReport;
      case 'assessment': return candidate.testScore !== null;
      case 'coding-test': return candidate.coding !== null;
      case 'ai-interview': return candidate.interview !== null;
      case 'human-interview': return false;
    }
  }

  saveDetails(candidateId: string, details: CandidateDetails): Observable<Candidate> {
    return this.http
      .put<Candidate>(`/api/candidates/${candidateId}/details`, details)
      .pipe(tap((candidate) => this.replace([candidate])));
  }

  /** The backend compares the score with the pass mark, and decides which step opens next. */
  private sendStep(draft: ApplicationDraft, type: FlowStepType, result: Partial<Candidate>): Observable<Candidate> {
    const { jobId, name, email, phone, flags, tabSwitches } = draft;
    return this.http
      .post<Candidate>('/api/candidates/steps', { jobId, name, email, phone, flags, tabSwitches, type, ...result })
      .pipe(tap((candidate) => this.keep(candidate)));
  }

  /** True for a pass, and for anyone HR moved forward by hand. */
  private clearedTest(candidate: Candidate, passMark: number): boolean {
    if (TEST_STAGES.has(candidate.stage)) {
      return false;
    }
    return (candidate.testScore ?? 0) >= passMark || candidate.stage === 'interview-invited' || candidate.interview !== null;
  }

  private keep(candidate: Candidate): void {
    this.candidateList.update((list) => [candidate, ...list.filter((person) => person.id !== candidate.id)]);
  }

  private replace(saved: Candidate[]): void {
    const byId = new Map(saved.map((candidate) => [candidate.id, candidate]));
    this.candidateList.update((list) => list.map((candidate) => byId.get(candidate.id) ?? candidate));
  }
}
