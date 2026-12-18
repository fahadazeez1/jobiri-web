import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { FlowStep, FlowStepType } from '../../core/models/flow-step.model';
import { NextStepRule, REVIEW, SendUnit, SendWhen } from '../../core/models/next-step-rule.model';
import { Job } from '../../core/models/job.model';
import { FlowPathService } from '../../core/services/flow-path.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { ShareJob } from '../../shared/share-job/share-job.component';

interface StepTemplate {
  type: FlowStepType;
  name: string;
  description: string;
  icon: string;
  /** The colour of this kind of step, from the tone classes in styles.scss. */
  tone: string;
  passMark: number;
}

const LINKS: Partial<Record<FlowStepType, { path: string; write: string; edit: string }>> = {
  form: { path: 'form', write: 'Build the form', edit: 'Edit form questions and must-have answers' },
  'resume-match': { path: 'resume', write: '', edit: 'Choose the skills and experience to look for' },
  assessment: { path: 'assessment', write: 'Write the questions and correct answers', edit: 'Edit questions and correct answers' },
  'coding-test': { path: 'coding', write: 'Write the coding question and expected answer', edit: 'Edit coding questions and expected answers' },
  'ai-interview': { path: 'interview', write: '', edit: 'Choose video or phone, and edit what the AI asks' },
};

@Component({
  selector: 'app-flow-builder',
  imports: [FormsModule, RouterLink, NzButtonModule, NzIconModule, NzInputModule, NzInputNumberModule, NzSelectModule, DotLoader, ShareJob],
  templateUrl: './flow-builder.component.html',
  styleUrl: './flow-builder.component.scss',
})
export class FlowBuilder {
  private readonly jobService = inject(JobService);
  private readonly message = inject(NzMessageService);
  private readonly flowPath = inject(FlowPathService);
  private readonly helper = inject(HelperService);

  readonly jobId = input.required<string>();

  protected readonly sendOptions: { label: string; value: SendWhen }[] = [
    { label: 'Right away', value: 'now' },
    { label: 'After some time', value: 'after' },
    { label: 'On a later day, at a set time', value: 'at' },
  ];
  protected readonly units: { label: string; value: SendUnit }[] = [
    { label: 'minutes', value: 'minutes' },
    { label: 'hours', value: 'hours' },
    { label: 'days', value: 'days' },
  ];
  protected readonly maxScore = ConstantExtension.MAX_SCORE;
  protected readonly templates: StepTemplate[] = [
    { type: 'form', name: 'Form', description: 'Ask your own questions', icon: 'profile', tone: 'tone-1', passMark: 0 },
    { type: 'resume-match', name: 'Resume match', description: 'Compares the resume with the job', icon: 'file-search', tone: 'tone-6', passMark: 6 },
    { type: 'assessment', name: 'Assessment', description: '10 questions, 10 minutes', icon: 'form', tone: 'tone-2', passMark: 8 },
    { type: 'ai-interview', name: 'AI interview', description: '15 minutes by video', icon: 'audio', tone: 'tone-7', passMark: 7.5 },
    { type: 'coding-test', name: 'Coding test', description: 'Code that runs against your tests', icon: 'code', tone: 'tone-3', passMark: 7 },
    { type: 'human-interview', name: 'Interview with your team', description: '30 minutes with a person', icon: 'team', tone: 'tone-4', passMark: 7 },
  ];

  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly steps = linkedSignal<FlowStep[]>(() => this.job()?.steps ?? []);
  protected readonly shortlistSize = linkedSignal(() => this.job()?.shortlistSize ?? 2);
  protected readonly suggestAfter = linkedSignal<number | null>(() => this.job()?.suggestAfter ?? null);
  protected readonly hasAiInterview = computed(() => this.steps().some((step) => step.type === 'ai-interview'));
  private readonly kinds = new Map(this.templates.map((template) => [template.type, template]));
  protected readonly kindOf = computed(() => new Map(this.steps().map((step) => [step.id, this.kinds.get(step.type)])));
  protected readonly saving = signal(false);
  protected readonly sharing = signal<Job | null>(null);

  protected readonly descriptions = computed(
    () => new Map(this.steps().map((step) => [step.id, this.jobService.stepDescription(this.jobId(), step)])),
  );
  protected readonly unwritten = computed(() => this.steps().filter((step) => this.jobService.needsQuestions(this.jobId(), step.type)));
  private readonly unwrittenIds = computed(() => new Set(this.unwritten().map((step) => step.id)));
  protected readonly links = computed(
    () =>
      new Map(
        this.steps().map((step) => {
          const missing = this.unwrittenIds().has(step.id);
          const link = LINKS[step.type];
          return [step.id, link ? { path: link.path, missing, text: missing ? link.write : link.edit } : null];
        }),
      ),
  );
  /** A candidate takes each of these once, so a flow can hold one of each. */
  protected readonly used = computed(() => new Set(this.steps().filter((step) => step.type !== 'human-interview').map((step) => step.type)));

  /** For each step: where people go when they pass, and when their link is sent. */
  protected readonly nextRules = computed(() => {
    const steps = this.steps();
    const used = new Set(this.flowPath.path(steps).map((step) => step.id));
    const now = new Date();
    return new Map(
      steps.map((step, index) => {
        const rule = this.flowPath.rule(step);
        const target = this.flowPath.nextStep(steps, step);
        const sentAt = rule.when === 'now' ? 'right away' : `on ${this.helper.formatWhen(this.flowPath.sendAt(step, now))}`;
        return [step.id, {
          rule,
          target: target?.id ?? REVIEW,
          options: [...steps.slice(index + 1).map(({ id, name }) => ({ label: name, value: id })), { label: 'Stop, and I will review them', value: REVIEW }],
          passText: step.type === 'form' ? 'When every must-have is met' : `When they score ${step.passMark} or more`,
          isHuman: step.type === 'human-interview',
          // A person runs this one, so its invite comes from Schedule interview.
          toHuman: target?.type === 'human-interview',
          skipped: !used.has(step.id),
          sendsLink: !!target && target.type !== 'human-interview',
          example: target
            ? `Someone who passes now gets an email with the link to ${target.name} ${sentAt}. Otherwise nothing is sent, and the next step stays closed.`
            : 'No link is sent. They wait for your decision.',
        }];
      }),
    );
  });

  /** Nothing can open by itself after a person's interview, so it has to come last. */
  protected readonly humanTooEarly = computed(() => {
    const path = this.flowPath.path(this.steps());
    const first = path.findIndex((step) => step.type === 'human-interview');
    return first >= 0 && path.slice(first).some((step) => step.type !== 'human-interview');
  });

  protected editNext(index: number, changes: Partial<NextStepRule>): void {
    this.edit(index, { next: { ...this.flowPath.rule(this.steps()[index]), ...changes } });
  }

  /** Choosing the very next step means "follow the order", so moving steps around still works. */
  protected setTarget(index: number, stepId: string): void {
    this.editNext(index, { goTo: stepId === this.steps()[index + 1]?.id ? null : stepId });
  }

  protected setWhen(index: number, when: SendWhen): void {
    this.editNext(index, { when, amount: 1 });
  }

  protected keep(): void {
    this.jobService.keepFlow(this.jobId(), this.steps(), this.shortlistSize(), this.waitFor());
  }

  protected add(template: StepTemplate): void {
    const { type, name, description, passMark } = template;
    const step: FlowStep = { id: `s${Date.now()}`, type, name, description, passMark };
    this.steps.update((steps) => {
      const index = this.bestPlace(steps, type);
      return [...steps.slice(0, index), step, ...steps.slice(index)];
    });
  }

  protected remove(index: number): void {
    this.steps.update((steps) => steps.filter((_, position) => position !== index));
  }

  protected move(index: number, change: number): void {
    this.steps.update((steps) => {
      const next = [...steps];
      [next[index], next[index + change]] = [next[index + change], next[index]];
      return next;
    });
  }

  protected edit(index: number, changes: Partial<FlowStep>): void {
    this.steps.update((steps) => steps.map((step, position) => (position === index ? { ...step, ...changes } : step)));
  }

  protected save(): void {
    const job = this.job();
    if (!job || !this.steps().length) {
      this.message.warning('Add at least one step first');
      return;
    }
    if (this.unwritten().length) {
      this.message.warning(`Write the questions for ${this.unwritten()[0].name} first`);
      return;
    }
    if (this.humanTooEarly()) {
      this.message.warning('Move the interview with your team below the steps candidates take by themselves');
      return;
    }
    const problem = this.suggestionProblem();
    if (problem) {
      this.message.warning(problem);
      return;
    }
    const publishing = job.status === 'draft';
    this.saving.set(true);
    this.jobService
      .saveFlow(job.id, this.steps(), this.shortlistSize(), this.suggestAfter(), publishing)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe(() => {
        this.message.success(publishing ? 'Job published' : 'Hiring flow saved');
        if (publishing) {
          this.sharing.set(this.job() ?? null);
        }
      });
  }

  private suggestionProblem(): string | null {
    if (!this.hasAiInterview()) {
      return null;
    }
    const after = this.suggestAfter();
    if (after === null) {
      return 'In the Shortlist box, say after how many interviews you want the suggestion';
    }
    return after < this.shortlistSize() ? `To suggest ${this.shortlistSize()} people, wait for at least ${this.shortlistSize()} interviews` : null;
  }

  /** A number that is too small is not kept while HR is still editing. */
  private waitFor(): number | null {
    return this.suggestionProblem() ? null : this.suggestAfter();
  }

  /** A form goes first, then the resume, and tests go before the interviews. HR can still move them. */
  private bestPlace(steps: FlowStep[], type: FlowStepType): number {
    if (type === 'form') {
      return 0;
    }
    if (type === 'resume-match') {
      return steps[0]?.type === 'form' ? 1 : 0;
    }
    const interviews: FlowStepType[] = type === 'ai-interview' ? ['human-interview'] : ['ai-interview', 'human-interview'];
    const index = steps.findIndex((step) => interviews.includes(step.type));
    return type === 'human-interview' || index < 0 ? steps.length : index;
  }
}
