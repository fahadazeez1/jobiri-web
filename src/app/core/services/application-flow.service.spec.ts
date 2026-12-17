import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApplyPage } from '../models/apply-page.model';
import { CodingResult } from '../models/coding-result.model';
import { DEFAULT_NEXT } from '../models/next-step-rule.model';
import { JobService } from './job.service';
import { ResumeMatchService } from './resume-match.service';
import { ApplicationFlowService } from './application-flow.service';
import { ApplicationService } from './application.service';
import { CandidateService } from './candidate.service';

const JOB = 'frontend-engineer';
const answer = (accepted: boolean) => [{ question: 'Q', answer: 'Yes', mustAnswer: 'Yes', accepted }];
const coding = (score: number): CodingResult => ({ score, minutesTaken: 1, answers: [] });

describe('ApplicationFlowService', () => {
  let flow: ApplicationFlowService;
  let application: ApplicationService;
  let candidates: CandidateService;

  const open = (): ApplyPage[] =>
    (['form', 'resume', 'assessment', 'coding', 'details', 'interview'] as ApplyPage[]).filter((page) => flow.canOpen(page));
  const sendForm = async (accepted: boolean): Promise<void> =>
    application.stepSent((await firstValueFrom(candidates.submitForm(application.draft(), answer(accepted)))).id);
  const sendResume = async (fits: boolean): Promise<void> => {
    const text = TestBed.inject(ResumeMatchService).sampleFor(TestBed.inject(JobService).getResumeSetup(JOB), 'Test Person', 'Engineer', fits);
    application.stepSent((await firstValueFrom(candidates.submitResume(application.draft(), text))).id);
  };
  const sendTest = async (score: number): Promise<void> =>
    application.stepSent((await firstValueFrom(candidates.submitTest(application.draft(), score, []))).id);
  const sendCoding = async (score: number): Promise<void> =>
    application.stepSent((await firstValueFrom(candidates.submitCoding(application.draft(), coding(score)))).id);

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    flow = TestBed.inject(ApplicationFlowService);
    application = TestBed.inject(ApplicationService);
    candidates = TestBed.inject(CandidateService);
    application.start(JOB, 'Test Person', 'test.person@example.com', '9000012345', null);
  });

  it('opens one step at a time, in the order HR set', async () => {
    expect(open()).toEqual(['form']);
    await sendForm(true);
    expect(open()).toEqual(['resume']);
    await sendResume(true);
    expect(flow.nextPage()).toBe('assessment');
    await sendTest(8);
    expect(flow.nextPage()).toBe('coding');
    await sendCoding(7);
    // The sample flow sends the interview link the next morning.
    expect(flow.nextPage()).toBe('status');
    expect(flow.canOpen('details')).toBe(false);
    candidates.sendInviteNow(application.draft().candidateId ?? '');
    expect(flow.nextPage()).toBe('details');
    expect(flow.canOpen('interview')).toBe(false);
    await firstValueFrom(candidates.saveDetails(application.draft().candidateId ?? '', { skills: ['Angular'] }));
    expect(flow.nextPage()).toBe('interview');
  });

  it('stops at a missed must-have answer', async () => {
    await sendForm(false);
    expect(flow.nextPage()).toBe('status');
    expect(open()).toEqual([]);
  });

  it('stops at a resume that does not match', async () => {
    await sendForm(true);
    await sendResume(false);
    expect(flow.nextPage()).toBe('status');
    expect(flow.canOpen('assessment')).toBe(false);
  });

  it('stops just below the test pass mark', async () => {
    await sendForm(true);
    await sendResume(true);
    await sendTest(7.9);
    expect(flow.nextPage()).toBe('status');
    expect(open()).toEqual(['resume', 'assessment']); // their own results only
  });

  it('stops just below the coding pass mark', async () => {
    await sendForm(true);
    await sendResume(true);
    await sendTest(10);
    await sendCoding(6.9);
    expect(flow.nextPage()).toBe('status');
    expect(flow.canOpen('details')).toBe(false);
    expect(flow.canOpen('interview')).toBe(false);
  });

  it('opens the rest only after HR makes an exception', async () => {
    await sendForm(true);
    await sendResume(true);
    await sendTest(5);
    candidates.moveStage([application.draft().candidateId ?? ''], 'interview-invited');
    expect(flow.nextPage()).toBe('details');
  });

  it('jumps to the step HR chose', async () => {
    const jobs = TestBed.inject(JobService);
    const steps = jobs.findJob(JOB)?.steps ?? [];
    const interview = steps.find((step) => step.type === 'ai-interview')?.id ?? null;
    jobs.keepFlow(JOB, steps.map((step) => (step.type === 'assessment' ? { ...step, next: { ...DEFAULT_NEXT, goTo: interview } } : step)), 2);
    await sendForm(true);
    await sendResume(true);
    await sendTest(9);
    expect(flow.pages()).toEqual(['form', 'resume', 'assessment', 'details', 'interview']);
    expect(candidates.findCandidate(application.draft().candidateId ?? '')?.stage).toBe('interview-invited');
  });
});
