import { Injectable, inject } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';
import { ConstantExtension } from '../constants/constant-extension';
import { CANDIDATES, buildSampleInterview } from '../data/mock-candidates';
import { Activity } from '../models/activity.model';
import { ApplicationDraft } from '../models/application-draft.model';
import { Candidate, CandidateStage, TEST_STAGES } from '../models/candidate.model';
import { CodingResult } from '../models/coding-result.model';
import { FlowStep, FlowStepType } from '../models/flow-step.model';
import { FormAnswer } from '../models/form-answer.model';
import { IntegrityFlag } from '../models/integrity-flag.model';
import { InterviewMode } from '../models/interview-result.model';
import { StepInvite } from '../models/step-invite.model';
import { StageCount } from '../models/stage-count.model';
import { TestAnswer } from '../models/test-answer.model';
import { ActivityService } from './activity.service';
import { DemoStoreService } from './demo-store.service';
import { FlowPathService } from './flow-path.service';
import { HelperService } from './helper.service';
import { JobService } from './job.service';
import { ResumeMatchService } from './resume-match.service';

const PASSED_INTERVIEW: ReadonlySet<CandidateStage> = new Set(['interview-passed', 'shortlisted', 'selected']);
const SHORTLIST: ReadonlySet<CandidateStage> = new Set(['shortlisted', 'selected']);

const STAGE_EVENTS: Record<CandidateStage, { icon: string; tone: Activity['tone']; text: string }> = {
  'form-failed': { icon: 'profile', tone: 'reject', text: 'moved back to the form' },
  'resume-failed': { icon: 'file-search', tone: 'reject', text: 'moved back to the resume match' },
  'test-invited': { icon: 'form', tone: 'neutral', text: 'sent back to the tests' },
  'coding-failed': { icon: 'code', tone: 'reject', text: 'moved back to the coding test' },
  'assessment-failed': { icon: 'form', tone: 'reject', text: 'moved back to the test stage' },
  'interview-invited': { icon: 'mail', tone: 'neutral', text: 'invited to the AI interview' },
  'interview-failed': { icon: 'audio', tone: 'reject', text: 'did not pass the AI interview' },
  'interview-passed': { icon: 'audio', tone: 'pass', text: 'moved to passed interview' },
  shortlisted: { icon: 'star', tone: 'pass', text: 'added to the shortlist' },
  selected: { icon: 'trophy', tone: 'pass', text: 'selected for the job' },
  'not-selected': { icon: 'stop', tone: 'reject', text: 'marked as not selected' },
};

/** Holds static data for now. Replace each method body with an HttpClient call later. */
@Injectable({ providedIn: 'root' })
export class CandidateService {
  private readonly jobService = inject(JobService);
  private readonly activityService = inject(ActivityService);
  private readonly flowPath = inject(FlowPathService);
  private readonly helper = inject(HelperService);
  private readonly resumeMatch = inject(ResumeMatchService);
  private readonly candidateList = inject(DemoStoreService).savedSignal<Candidate[]>('candidates', CANDIDATES);

  readonly candidates = this.candidateList.asReadonly();

  /** Pass ConstantExtension.ALL for every job. */
  forJob(jobId: string): Candidate[] {
    const all = this.candidateList();
    return jobId === ConstantExtension.ALL ? all : all.filter((candidate) => candidate.jobId === jobId);
  }

  findCandidate(candidateId: string): Candidate | undefined {
    return this.candidateList().find((candidate) => candidate.id === candidateId);
  }

  findByEmail(jobId: string, email: string): Candidate | undefined {
    const wanted = email.trim().toLowerCase();
    return this.forJob(jobId).find((candidate) => candidate.email === wanted);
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

  updateStage(candidateId: string, stage: CandidateStage): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.moveStage([candidateId], stage)),
    );
  }

  /** Changes the stage at once. The pipeline board and bulk actions use this. */
  moveStage(candidateIds: string[], stage: CandidateStage): void {
    const wanted = new Set(candidateIds);
    const moved = this.candidateList().filter((candidate) => wanted.has(candidate.id));
    this.candidateList.update((list) =>
      list.map((candidate) => (wanted.has(candidate.id) ? { ...candidate, stage, movedByAdmin: true, nextInvite: null } : candidate)),
    );
    const { icon, tone, text } = STAGE_EVENTS[stage];
    const who = moved.length === 1 ? moved[0].name : `${moved.length} candidates`;
    this.activityService.log(icon, tone, `${who} ${text}`, moved.length === 1 ? moved[0].id : null);
  }

  submitForm(draft: ApplicationDraft, formAnswers: FormAnswer[]): Observable<Candidate> {
    const accepted = formAnswers.every((answer) => answer.accepted);
    return this.sendStep(draft, 'form', 'the form', { formAnswers }, accepted ? null : 'form-failed');
  }

  submitResume(draft: ApplicationDraft, text: string): Observable<Candidate> {
    const resumeReport = this.resumeMatch.match(text, this.jobService.getResumeSetup(draft.jobId));
    const passed = resumeReport.score >= this.jobService.passMark(draft.jobId, 'resume-match');
    const result = { resumeReport, resumeMatch: Math.round(resumeReport.score * 10) };
    return this.sendStep(draft, 'resume-match', 'the resume step', result, passed ? null : 'resume-failed');
  }

  submitTest(draft: ApplicationDraft, testScore: number, testAnswers: TestAnswer[]): Observable<Candidate> {
    const passed = testScore >= this.jobService.passMark(draft.jobId, 'assessment');
    return this.sendStep(draft, 'assessment', 'the test', { testScore, testAnswers }, passed ? null : 'assessment-failed');
  }

  submitCoding(draft: ApplicationDraft, coding: CodingResult): Observable<Candidate> {
    const passed = coding.score >= this.jobService.passMark(draft.jobId, 'coding-test');
    return this.sendStep(draft, 'coding-test', 'the coding test', { coding }, passed ? null : 'coding-failed');
  }

  /** Sends the waiting link now, instead of at the planned time. */
  sendInviteNow(candidateId: string): void {
    const candidate = this.findCandidate(candidateId);
    if (candidate?.nextInvite) {
      this.patch(candidateId, { nextInvite: { ...candidate.nextInvite, sendAt: new Date().toISOString() } });
      this.activityService.log('mail', 'neutral', `The link to ${candidate.nextInvite.stepName} was sent to ${candidate.name}`, candidateId);
    }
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

  saveDetails(candidateId: string, details: Partial<Candidate>): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.patch(candidateId, details)),
    );
  }

  finishInterview(candidateId: string, mode: InterviewMode, seconds: number, tabSwitches: number): void {
    const candidate = this.findCandidate(candidateId);
    if (!candidate) {
      return;
    }
    const interview = buildSampleInterview(this.jobService.getInterviewSetup(candidate.jobId), mode, seconds);
    if (tabSwitches > 0) {
      interview.risk = 'medium';
      interview.flags = [
        this.leftWindow(tabSwitches, 'the interview'),
      ];
    }
    const passed = interview.overall >= this.jobService.passMark(candidate.jobId, 'ai-interview');
    const saved: Candidate = { ...candidate, interview };
    this.patch(candidateId, {
      interview,
      stage: passed ? this.stageAfter(saved) : 'interview-failed',
      nextInvite: passed ? this.inviteAfter(saved, 'ai-interview') : null,
    });
  }

  /** Saves one step, then opens the next one only if this one was passed. */
  private sendStep(
    draft: ApplicationDraft, type: FlowStepType, stepName: string, result: Partial<Candidate>, failed: CandidateStage | null,
  ): Observable<Candidate> {
    const current = this.findCandidate(draft.candidateId ?? '') ?? this.newCandidate(draft);
    const left = draft.tabSwitches ? [this.leftWindow(draft.tabSwitches, stepName)] : [];
    const saved: Candidate = { ...current, ...result, testFlags: [...current.testFlags, ...draft.flags, ...left] };
    const stopped = !!failed || current.stage === 'not-selected';
    const candidate: Candidate = {
      ...saved,
      stage: current.stage === 'not-selected' ? current.stage : (failed ?? this.stageAfter(saved)),
      nextInvite: stopped ? null : this.inviteAfter(saved, type),
    };
    return of(candidate).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.candidateList.update((list) => [candidate, ...list.filter((person) => person.id !== candidate.id)])),
    );
  }

  /** The stage for the first step this person has not done yet. */
  private stageAfter(candidate: Candidate): CandidateStage {
    const next = this.waitingStep(candidate);
    if (next) {
      return next.type === 'ai-interview' ? 'interview-invited' : 'test-invited';
    }
    return candidate.interview ? 'interview-passed' : 'interview-invited';
  }

  private waitingStep(candidate: Candidate): FlowStep | undefined {
    return this.jobService.path(candidate.jobId).find((step) => step.type !== 'human-interview' && !this.hasDone(candidate, step.type));
  }

  /** Plans the message with the next link, at the time HR chose for the step that was just passed. */
  private inviteAfter(candidate: Candidate, type: FlowStepType): StepInvite | null {
    const passed = this.jobService.path(candidate.jobId).find((step) => step.type === type);
    const next = this.waitingStep(candidate);
    if (!passed || !next) {
      return null;
    }
    const sendAt = this.flowPath.sendAt(passed);
    const when = sendAt.getTime() > Date.now() ? `goes out on ${this.helper.formatWhen(sendAt)}` : 'was sent';
    this.activityService.log('mail', 'pass', `${candidate.name} passed ${passed.name}. The link to ${next.name} ${when}`, candidate.id);
    return { stepName: next.name, sendAt: sendAt.toISOString() };
  }

  private leftWindow(times: number, stepName: string): IntegrityFlag {
    return { time: 'Total', label: 'Left the window', detail: `${times} ${times === 1 ? 'time' : 'times'} during ${stepName}.` };
  }

  private newCandidate({ jobId, name, email, phone }: ApplicationDraft): Candidate {
    return {
      id: `${jobId}-${this.forJob(jobId).length + 1}`,
      jobId,
      name,
      email: email.trim().toLowerCase(),
      phone,
      city: '',
      currentRole: '',
      experienceYears: 0,
      noticePeriod: '',
      skills: [],
      education: '',
      source: 'Career page',
      currentCtc: null,
      expectedCtc: null,
      workHistory: [],
      appliedOn: new Date().toISOString(),
      formAnswers: [],
      testScore: null,
      testAnswers: [],
      coding: null,
      testFlags: [],
      resumeMatch: null,
      stage: 'test-invited',
      movedByAdmin: false,
      interview: null,
    };
  }

  /** True for a pass, and for anyone HR moved forward by hand. */
  private clearedTest(candidate: Candidate, passMark: number): boolean {
    if (TEST_STAGES.has(candidate.stage)) {
      return false;
    }
    return (candidate.testScore ?? 0) >= passMark || candidate.stage === 'interview-invited' || candidate.interview !== null;
  }

  private patch(candidateId: string, changes: Partial<Candidate>): void {
    this.candidateList.update((list) =>
      list.map((candidate) => (candidate.id === candidateId ? { ...candidate, ...changes } : candidate)),
    );
  }
}
