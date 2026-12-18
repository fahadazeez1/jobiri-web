import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, switchMap, tap } from 'rxjs';
import { ConstantExtension } from '../constants/constant-extension';
import { AssessmentQuestion } from '../models/assessment-question.model';
import { AssessmentSetup } from '../models/assessment-setup.model';
import { CodingQuestion } from '../models/coding-question.model';
import { CodingSetup } from '../models/coding-setup.model';
import { FormQuestion } from '../models/form-question.model';
import { FormSetup } from '../models/form-setup.model';
import { FlowStep, FlowStepType } from '../models/flow-step.model';
import { InterviewMode } from '../models/interview-result.model';
import { InterviewScript } from '../models/interview-script.model';
import { InterviewSetup } from '../models/interview-setup.model';
import { Job, JobStatus } from '../models/job.model';
import { JobSetup, SetupContents, SetupType } from '../models/job-setup.model';
import { LookupItem } from '../models/lookup-item.model';
import { PublicJobs } from '../models/public-jobs.model';
import { ResumeSetup } from '../models/resume-setup.model';
import { CodeRunnerService } from './code-runner.service';
import { FlowPathService } from './flow-path.service';
import { HelperService } from './helper.service';

const FUNCTION_NAME = /^[A-Za-z_$][\w$]*$/;

const EMPTY_SCRIPT: InterviewScript = {
  language: 'English', voice: 'asha', speed: 'normal', durationMinutes: 0, greeting: '', questions: [], closing: '',
  silenceSeconds: 8, silenceReply: '', timeUpReply: '', candidateQuestionReply: '',
};
/** Only seen for a moment when a job does not exist. Every real job has its own from the backend. */
const EMPTY_INTERVIEW: InterviewSetup = {
  jobId: '', modes: ['video'], scripts: { video: EMPTY_SCRIPT, phone: EMPTY_SCRIPT },
  calling: { fromHour: 10, toHour: 18, attempts: 1, retryHours: 1, voicemail: '' },
  skills: [], neverAsk: '', instructions: '', integrityChecks: [],
};

type SetupsByJob = { [Type in SetupType]: Record<string, SetupContents[Type]> };

const NO_SETUPS: SetupsByJob = { interview: {}, assessment: {}, form: {}, coding: {}, resume: {} };

/** Jobs and their questions. load() or loadPublic() fills it before a page opens. */
@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly http = inject(HttpClient);
  private readonly helper = inject(HelperService);
  private readonly codeRunner = inject(CodeRunnerService);
  private readonly flowPath = inject(FlowPathService);
  private readonly jobList = signal<Job[]>([]);
  private readonly setups = signal<SetupsByJob>(NO_SETUPS);
  private readonly applicants = signal<Record<string, number>>({});

  readonly jobs = this.jobList.asReadonly();

  /** Everything, for HR. */
  load(): Observable<void> {
    return forkJoin([this.http.get<Job[]>('/api/jobs'), this.http.get<JobSetup[]>('/api/job-setups')]).pipe(
      map(([jobs, setups]) => this.fill(jobs, setups)),
    );
  }

  /** Live jobs only, without the interview questions and expected answers. */
  loadPublic(jobId?: string): Observable<void> {
    return this.http.get<PublicJobs>('/api/public/jobs', { params: jobId ? { jobId } : {} }).pipe(
      map(({ jobs, setups, applicants }) => {
        this.fill(jobs, setups);
        this.applicants.set(applicants);
      }),
    );
  }

  /** How many people applied. For the pages candidates see. */
  applicantCount(jobId: string): number {
    return this.applicants()[jobId] ?? 0;
  }

  /** Options for a job dropdown. */
  readonly jobOptions = computed<LookupItem[]>(() => this.jobList().map((job) => ({ label: job.title, value: job.id })));
  readonly jobOptionsWithAll = computed<LookupItem[]>(() => [{ label: 'All jobs', value: ConstantExtension.ALL }, ...this.jobOptions()]);

  findJob(jobId: string): Job | undefined {
    return this.jobList().find((job) => job.id === jobId);
  }

  /** Pass mark of the first step of this type, or 0 when the job has no such step. */
  passMark(jobId: string, type: FlowStepType): number {
    return this.findJob(jobId)?.steps.find((step) => step.type === type)?.passMark ?? 0;
  }

  /** The steps people really go through, after HR's "where next" choices. */
  path(jobId: string): FlowStep[] {
    return this.flowPath.path(this.findJob(jobId)?.steps ?? []);
  }

  hasStep(jobId: string, type: FlowStepType): boolean {
    return this.path(jobId).some((step) => step.type === type);
  }

  createJob(job: Omit<Job, 'id'>): Observable<Job> {
    return this.http.post<Job>('/api/jobs', job).pipe(
      // The backend also writes a first set of interview questions.
      tap((created) => this.jobList.update((jobs) => [created, ...jobs])),
      switchMap((created) => this.load().pipe(map(() => created))),
    );
  }

  /** The AI writes and saves the form, the test and the interview of a new job. */
  writeAllQuestions(jobId: string): Observable<void> {
    return this.http.post<JobSetup[]>(`/api/jobs/${jobId}/questions`, null).pipe(
      map((setups) => setups.forEach(({ type, content }) => this.setups.update((all) => ({ ...all, [type]: { ...all[type], [jobId]: content } })))),
    );
  }

  /** A new set from the AI. It never repeats the questions in avoid. */
  writeQuestions<Question>(jobId: string, type: SetupType, avoid: string[]): Observable<Question[]> {
    return this.http.post<{ questions: Question[] }>(`/api/jobs/${jobId}/questions/${type}`, { avoid }).pipe(map(({ questions }) => questions));
  }

  saveFlow(jobId: string, steps: FlowStep[], shortlistSize: number, suggestAfter: number | null, publish: boolean): Observable<Job> {
    return this.http.put<Job>(`/api/jobs/${jobId}/flow`, { steps, shortlistSize, suggestAfter, publish }).pipe(tap((job) => this.replace(job)));
  }

  /** Puts the best people on the shortlist without waiting for the number HR chose. Load people and jobs again after it. */
  suggestNow(jobId: string): Observable<void> {
    return this.http.post<void>(`/api/jobs/${jobId}/suggestion`, null);
  }

  setStatus(jobId: string, status: JobStatus): Observable<Job> {
    return this.http.put<Job>(`/api/jobs/${jobId}/status`, { status }).pipe(tap((job) => this.replace(job)));
  }

  getInterviewSetup(jobId: string): InterviewSetup {
    return this.setups().interview[jobId] ?? EMPTY_INTERVIEW;
  }

  /** Older jobs could have both ways on. They stay on video until HR chooses. */
  modeOf({ modes }: InterviewSetup): InterviewMode {
    return modes.includes('phone') && !modes.includes('video') ? 'phone' : 'video';
  }

  interviewMode(jobId: string): InterviewMode {
    return this.modeOf(this.getInterviewSetup(jobId));
  }

  /** Phone calls are never recorded. */
  recordsVideo(jobId: string): boolean {
    return this.interviewMode(jobId) === 'video' && this.getInterviewSetup(jobId).recordVideo !== false;
  }

  /** Off unless HR turned it on. */
  recordsScreen(jobId: string): boolean {
    return this.interviewMode(jobId) === 'video' && !!this.getInterviewSetup(jobId).recordScreen;
  }

  saveInterviewSetup(setup: InterviewSetup): Observable<boolean> {
    return this.saveSetup('interview', setup);
  }

  getAssessmentSetup(jobId: string): AssessmentSetup {
    return this.setups().assessment[jobId] ?? { jobId, minutes: ConstantExtension.ASSESSMENT_MINUTES, questions: [] };
  }

  saveAssessmentSetup(setup: AssessmentSetup): Observable<boolean> {
    return this.saveSetup('assessment', setup);
  }

  getFormSetup(jobId: string): FormSetup {
    return this.setups().form[jobId] ?? { jobId, questions: [] };
  }

  saveFormSetup(setup: FormSetup): Observable<boolean> {
    return this.saveSetup('form', setup);
  }

  getCodingSetup(jobId: string): CodingSetup {
    return this.setups().coding[jobId] ?? { jobId, minutes: ConstantExtension.CODING_MINUTES, blockPaste: true, questions: [] };
  }

  saveCodingSetup(setup: CodingSetup): Observable<boolean> {
    return this.saveSetup('coding', setup);
  }

  /** Until HR changes it, this comes from the skills and experience in the job post. */
  getResumeSetup(jobId: string): ResumeSetup {
    const job = this.findJob(jobId);
    return this.setups().resume[jobId] ?? { jobId, mainSkills: job?.skills ?? [], goodSkills: [], minYears: parseInt(job?.experience ?? '', 10) || 0 };
  }

  saveResumeSetup(setup: ResumeSetup): Observable<boolean> {
    return this.saveSetup('resume', setup);
  }

  /** True when the step needs questions and HR has not written any yet. */
  needsQuestions(jobId: string, type: FlowStepType): boolean {
    const setups: Partial<Record<FlowStepType, { questions: unknown[] }>> = {
      form: this.getFormSetup(jobId),
      assessment: this.getAssessmentSetup(jobId),
      'coding-test': this.getCodingSetup(jobId),
    };
    return setups[type]?.questions.length === 0;
  }

  /** Explains what is missing from a form question, or returns null when it is ready. */
  formProblem(question: FormQuestion): string | null {
    if (this.helper.isEmpty(question.label)) {
      return 'Write the question';
    }
    return question.type.endsWith('choice') ? this.optionsProblem(question.options) : null;
  }

  /** Explains what is missing from a coding question, or returns null when it is ready. */
  codingProblem(question: CodingQuestion): string | null {
    if (this.helper.isEmpty(question.title) || this.helper.isEmpty(question.prompt)) {
      return 'Write a title and what to build';
    }
    if (!FUNCTION_NAME.test(question.functionName)) {
      return 'Give the function a name with no spaces';
    }
    if (this.helper.isEmpty(question.solution)) {
      return 'Write the expected answer';
    }
    if (!question.tests.length) {
      return 'Add at least one test';
    }
    const broken = question.tests.findIndex((test) => !this.codeRunner.parseInput(test.input) || !this.codeRunner.isValue(test.expected));
    return broken < 0 ? null : `Test ${broken + 1} needs valid values. Put text in "double quotes"`;
  }

  /** Explains what is missing from a test question, or returns null when it is ready. */
  questionProblem(question: AssessmentQuestion): string | null {
    if (this.helper.isEmpty(question.text)) {
      return 'Write the question';
    }
    return this.optionsProblem(question.options) ?? (question.answerIndex === null ? 'Mark the correct answer' : null);
  }

  stepDescription(jobId: string, step: FlowStep): string {
    if (step.type === 'assessment') {
      const { questions, minutes } = this.getAssessmentSetup(jobId);
      return `${questions.length} ${questions.length === 1 ? 'question' : 'questions'}, ${minutes} minutes`;
    }
    if (step.type === 'form') {
      const { length } = this.getFormSetup(jobId).questions;
      return `${length} ${length === 1 ? 'question' : 'questions'}`;
    }
    if (step.type === 'resume-match') {
      const { mainSkills, goodSkills, minYears } = this.getResumeSetup(jobId);
      const count = mainSkills.length + goodSkills.length;
      const skills = `Looks for ${count} ${count === 1 ? 'skill' : 'skills'}`;
      return minYears ? `${skills} and ${minYears} or more ${minYears === 1 ? 'year' : 'years'} of experience` : skills;
    }
    if (step.type === 'coding-test') {
      const { questions, minutes } = this.getCodingSetup(jobId);
      return `${questions.length} coding ${questions.length === 1 ? 'question' : 'questions'}, ${minutes} minutes`;
    }
    if (step.type === 'ai-interview') {
      const mode = this.interviewMode(jobId);
      return `Up to ${this.getInterviewSetup(jobId).scripts[mode].durationMinutes} minutes by ${mode}${this.recordsScreen(jobId) ? ', with screen recording' : ''}`;
    }
    return step.description;
  }

  /** Keeps unsaved steps when HR leaves the flow page to write questions. */
  keepFlow(jobId: string, steps: FlowStep[], shortlistSize: number, suggestAfter: number | null): void {
    this.jobList.update((jobs) => jobs.map((job) => (job.id === jobId ? { ...job, steps, shortlistSize, suggestAfter } : job)));
    this.http.put<Job>(`/api/jobs/${jobId}/flow`, { steps, shortlistSize, suggestAfter, publish: false }).subscribe();
  }

  publicLink(jobId: string): string {
    return `${location.origin}/apply/${jobId}`;
  }

  private saveSetup<Type extends SetupType>(type: Type, setup: SetupContents[Type]): Observable<boolean> {
    return this.http.put<JobSetup>(`/api/jobs/${setup.jobId}/setups/${type}`, setup).pipe(
      tap(() => this.setups.update((setups) => ({ ...setups, [type]: { ...setups[type], [setup.jobId]: setup } }))),
      map(() => true),
    );
  }

  private fill(jobs: Job[], setups: JobSetup[]): void {
    const byJob = structuredClone(NO_SETUPS);
    setups.forEach(({ jobId, type, content }) => Object.assign(byJob[type], { [jobId]: content }));
    this.setups.set(byJob);
    this.jobList.set(jobs);
  }

  private replace(saved: Job): void {
    this.jobList.update((jobs) => jobs.map((job) => (job.id === saved.id ? saved : job)));
  }

  private optionsProblem(list: string[]): string | null {
    const options = list.map((option) => option.trim().toLowerCase());
    if (options.some((option) => !option)) {
      return 'Fill in every option, or remove the empty ones';
    }
    if (options.length < ConstantExtension.MIN_OPTIONS) {
      return `Add at least ${ConstantExtension.MIN_OPTIONS} options`;
    }
    return new Set(options).size === options.length ? null : 'Two options are the same';
  }
}
