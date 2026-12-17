import { Injectable, computed, inject } from '@angular/core';
import { Observable, delay, of, tap } from 'rxjs';
import { ConstantExtension } from '../constants/constant-extension';
import { CODING_SETUPS } from '../data/mock-coding';
import { FORM_SETUPS } from '../data/mock-forms';
import { ASSESSMENT_SETUPS } from '../data/mock-assessments';
import { JOBS } from '../data/mock-data';
import { RESUME_SETUPS } from '../data/mock-resumes';
import { INTERVIEW_SETUPS, buildDefaultInterview } from '../data/mock-interviews';
import { AssessmentQuestion } from '../models/assessment-question.model';
import { AssessmentSetup } from '../models/assessment-setup.model';
import { CodingQuestion } from '../models/coding-question.model';
import { CodingSetup } from '../models/coding-setup.model';
import { FormQuestion } from '../models/form-question.model';
import { FormSetup } from '../models/form-setup.model';
import { FlowStep, FlowStepType } from '../models/flow-step.model';
import { InterviewSetup } from '../models/interview-setup.model';
import { Job, JobStatus } from '../models/job.model';
import { LookupItem } from '../models/lookup-item.model';
import { ResumeSetup } from '../models/resume-setup.model';
import { CodeRunnerService } from './code-runner.service';
import { DemoStoreService } from './demo-store.service';
import { FlowPathService } from './flow-path.service';
import { HelperService } from './helper.service';

const FUNCTION_NAME = /^[A-Za-z_$][\w$]*$/;

/** Holds static data for now. Replace each method body with an HttpClient call later. */
@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly helper = inject(HelperService);
  private readonly store = inject(DemoStoreService);
  private readonly codeRunner = inject(CodeRunnerService);
  private readonly flowPath = inject(FlowPathService);
  private readonly jobList = this.store.savedSignal<Job[]>('jobs', JOBS);
  private readonly setups = this.store.savedSignal<Record<string, InterviewSetup>>('interviews', INTERVIEW_SETUPS);
  private readonly assessments = this.store.savedSignal<Record<string, AssessmentSetup>>('assessments', ASSESSMENT_SETUPS);
  private readonly forms = this.store.savedSignal<Record<string, FormSetup>>('forms', FORM_SETUPS);
  private readonly codingSetups = this.store.savedSignal<Record<string, CodingSetup>>('coding', CODING_SETUPS);

  private readonly resumeSetups = this.store.savedSignal<Record<string, ResumeSetup>>('resumes', RESUME_SETUPS);

  readonly jobs = this.jobList.asReadonly();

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
    const slug = this.helper.toSlug(job.title) || 'job';
    const id = this.findJob(slug) ? `${slug}-${this.jobList().length + 1}` : slug;
    const created: Job = { ...job, id };
    return of(created).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.jobList.update((jobs) => [created, ...jobs])),
    );
  }

  saveFlow(jobId: string, steps: FlowStep[], shortlistSize: number, publishedOn: string | null): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() =>
        this.jobList.update((jobs) =>
          jobs.map((job) =>
            job.id === jobId
              ? { ...job, steps, shortlistSize, ...(publishedOn ? { status: 'live' as const, postedOn: publishedOn } : {}) }
              : job,
          ),
        ),
      ),
    );
  }

  setStatus(jobId: string, status: JobStatus): void {
    this.jobList.update((jobs) => jobs.map((job) => (job.id === jobId ? { ...job, status } : job)));
  }

  getInterviewSetup(jobId: string): InterviewSetup {
    return this.setups()[jobId] ?? buildDefaultInterview(jobId);
  }

  saveInterviewSetup(setup: InterviewSetup): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.setups.update((setups) => ({ ...setups, [setup.jobId]: setup }))),
    );
  }

  getAssessmentSetup(jobId: string): AssessmentSetup {
    return this.assessments()[jobId] ?? { jobId, minutes: ConstantExtension.ASSESSMENT_MINUTES, questions: [] };
  }

  saveAssessmentSetup(setup: AssessmentSetup): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.assessments.update((assessments) => ({ ...assessments, [setup.jobId]: setup }))),
    );
  }

  getFormSetup(jobId: string): FormSetup {
    return this.forms()[jobId] ?? { jobId, questions: [] };
  }

  saveFormSetup(setup: FormSetup): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.forms.update((forms) => ({ ...forms, [setup.jobId]: setup }))),
    );
  }

  getCodingSetup(jobId: string): CodingSetup {
    return this.codingSetups()[jobId] ?? { jobId, minutes: ConstantExtension.CODING_MINUTES, blockPaste: true, questions: [] };
  }

  saveCodingSetup(setup: CodingSetup): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.codingSetups.update((setups) => ({ ...setups, [setup.jobId]: setup }))),
    );
  }

  /** Until HR changes it, this comes from the skills and experience in the job post. */
  getResumeSetup(jobId: string): ResumeSetup {
    const job = this.findJob(jobId);
    return this.resumeSetups()[jobId] ?? { jobId, mainSkills: job?.skills ?? [], goodSkills: [], minYears: parseInt(job?.experience ?? '', 10) || 0 };
  }

  saveResumeSetup(setup: ResumeSetup): Observable<boolean> {
    return of(true).pipe(
      delay(ConstantExtension.MOCK_DELAY_MS),
      tap(() => this.resumeSetups.update((setups) => ({ ...setups, [setup.jobId]: setup }))),
    );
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
      const { modes, scripts } = this.getInterviewSetup(jobId);
      return modes.map((mode) => `${scripts[mode].durationMinutes} minutes by ${mode}`).join(', or ');
    }
    return step.description;
  }

  /** Keeps unsaved steps when HR leaves the flow page to write questions. */
  keepFlow(jobId: string, steps: FlowStep[], shortlistSize: number): void {
    this.jobList.update((jobs) => jobs.map((job) => (job.id === jobId ? { ...job, steps, shortlistSize } : job)));
  }

  publicLink(jobId: string): string {
    return `${location.origin}/apply/${jobId}`;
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
