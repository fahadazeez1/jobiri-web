import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { JOBS } from '../data/mock-data';
import { ApplyPage } from '../models/apply-page.model';
import { Candidate } from '../models/candidate.model';
import { DEFAULT_NEXT } from '../models/next-step-rule.model';
import { Job } from '../models/job.model';
import { ApplicationFlowService } from './application-flow.service';
import { ApplicationService } from './application.service';
import { CandidateService } from './candidate.service';
import { JobService } from './job.service';

const JOB = 'frontend-engineer';
const ID = 'test-person';
const NEW_PERSON = {
  id: ID, jobId: JOB, stage: 'test-invited', skills: [], formAnswers: [], resumeReport: null, testScore: null, coding: null, interview: null,
  nextInvite: null,
} as unknown as Candidate;
const FORM = [{ question: 'Q', answer: 'Yes', mustAnswer: 'Yes', accepted: true }];
const RESUME = { score: 9 } as Candidate['resumeReport'];
const CODING = { score: 8, minutesTaken: 1, answers: [] };

/** The backend decides the stage. These tests check which pages each stage opens. */
describe('ApplicationFlowService', () => {
  let flow: ApplicationFlowService;
  let http: HttpTestingController;

  const loadJobs = (jobs: Job[] = JOBS): void => {
    TestBed.inject(JobService).loadPublic().subscribe();
    http.expectOne('/api/public/jobs').flush({ jobs, setups: [], applicants: { [JOB]: 3 } });
  };
  const show = (changes: Partial<Candidate>): void => {
    TestBed.inject(CandidateService).loadOne(ID).subscribe();
    http.expectOne(`/api/candidates/${ID}`).flush({ ...NEW_PERSON, ...changes });
  };
  const open = (): ApplyPage[] =>
    (['form', 'resume', 'assessment', 'coding', 'details', 'interview'] as ApplyPage[]).filter((page) => flow.canOpen(page));

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    flow = TestBed.inject(ApplicationFlowService);
    loadJobs();
    TestBed.inject(ApplicationService).start(JOB, 'Test Person', 'test.person@example.com', '9000012345', ID);
  });

  it('opens one step at a time, in the order HR set', () => {
    show({});
    expect(open()).toEqual(['form']);
    show({ formAnswers: FORM });
    expect(open()).toEqual(['resume']);
    show({ formAnswers: FORM, resumeReport: RESUME });
    expect(flow.nextPage()).toBe('assessment');
    show({ formAnswers: FORM, resumeReport: RESUME, testScore: 8 });
    expect(flow.nextPage()).toBe('coding');
    const done: Partial<Candidate> = { formAnswers: FORM, resumeReport: RESUME, testScore: 8, coding: CODING, stage: 'interview-invited' };
    show({ ...done, nextInvite: { stepName: 'AI interview', sendAt: new Date(Date.now() + 60_000).toISOString() } });
    expect(flow.nextPage()).toBe('status');
    expect(flow.canOpen('interview')).toBe(false);
    show({ ...done, nextInvite: { stepName: 'AI interview', sendAt: new Date(Date.now() - 1000).toISOString() } });
    expect(flow.nextPage()).toBe('details');
    show({ ...done, skills: ['Angular'] });
    expect(flow.nextPage()).toBe('interview');
    show({ ...done, skills: ['Angular'], stage: 'interview-passed', interview: { overall: 8 } as Candidate['interview'] });
    expect(flow.nextPage()).toBe('status');
    expect(flow.canOpen('interview')).toBe(false);
  });

  it('closes every step after a failed one, except their own results', () => {
    show({ stage: 'form-failed', formAnswers: FORM });
    expect(open()).toEqual([]);
    show({ stage: 'assessment-failed', formAnswers: FORM, resumeReport: RESUME, testScore: 7.9 });
    expect(flow.nextPage()).toBe('status');
    expect(open()).toEqual(['resume', 'assessment']);
  });

  it('opens the rest only after HR makes an exception', () => {
    show({ stage: 'interview-invited', formAnswers: FORM, resumeReport: RESUME, testScore: 5 });
    expect(flow.nextPage()).toBe('details');
  });

  it('jumps to the step HR chose', () => {
    const interview = JOBS.find((job) => job.id === JOB)?.steps.find((step) => step.type === 'ai-interview')?.id ?? null;
    loadJobs(JOBS.map((job) => ({
      ...job, steps: job.steps.map((step) => (step.type === 'assessment' ? { ...step, next: { ...DEFAULT_NEXT, goTo: interview } } : step)),
    })));
    expect(flow.pages()).toEqual(['form', 'resume', 'assessment', 'details', 'interview']);
  });

  it('asks someone to verify again when their application is gone', () => {
    TestBed.inject(CandidateService).loadOne(ID).subscribe();
    http.expectOne(`/api/candidates/${ID}`).flush({ detail: 'gone' }, { status: 404, statusText: 'Not Found' });
    expect(flow.nextPage()).toBe('verify');
  });
});
