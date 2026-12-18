import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { CallSettings } from '../../core/models/call-settings.model';
import { InterviewMode } from '../../core/models/interview-result.model';
import { InterviewScript } from '../../core/models/interview-script.model';
import { InterviewSetup } from '../../core/models/interview-setup.model';
import { InterviewSkill } from '../../core/models/interview-skill.model';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { ScriptEditor } from './script-editor/script-editor.component';
import { ScriptPreview } from './script-preview/script-preview.component';

const MODE_NAMES: Record<InterviewMode, string> = { video: 'Video', phone: 'Phone' };
const HOURS_IN_DAY = 24;

@Component({
  selector: 'app-interview-setup',
  imports: [
    FormsModule, RouterLink, NzButtonModule, NzCheckboxModule, NzIconModule, NzInputModule, NzInputNumberModule,
    NzSegmentedModule, NzSelectModule, DotLoader, ScriptEditor, ScriptPreview,
  ],
  templateUrl: './interview-setup.component.html',
  styleUrl: './interview-setup.component.scss',
})
export class InterviewSetupPage {
  private readonly jobService = inject(JobService);
  private readonly helper = inject(HelperService);
  private readonly message = inject(NzMessageService);
  private readonly router = inject(Router);

  readonly jobId = input.required<string>();

  protected readonly totalWeight = ConstantExtension.TOTAL_WEIGHT;
  protected readonly checks = inject(MasterLookupService).getLookup('integrityCheck');
  protected readonly modeNames = MODE_NAMES;
  protected readonly modeOptions: { value: InterviewMode; label: string; detail: string }[] = [
    { value: 'video', label: 'Video', detail: 'In the browser, with camera and voice checks' },
    { value: 'phone', label: 'Phone', detail: 'Not connected yet. You can prepare the script' },
  ];
  protected readonly hours = Array.from({ length: HOURS_IN_DAY }, (_, hour) => ({
    label: `${hour % 12 || 12}:00 ${hour < 12 ? 'am' : 'pm'}`,
    value: hour,
  }));

  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly setup = linkedSignal<InterviewSetup>(() => this.jobService.getInterviewSetup(this.jobId()));
  protected readonly weight = computed(() => this.setup().skills.reduce((sum, skill) => sum + skill.weight, 0));
  protected readonly skillOptions = computed(() => this.setup().skills.map((skill) => ({ label: skill.name, value: skill.id })));
  protected readonly tabs = computed(() => this.setup().modes.map((mode) => ({ label: `${MODE_NAMES[mode]} script`, value: mode })));
  protected readonly selectedMode = signal<InterviewMode>('video');
  protected readonly mode = computed<InterviewMode>(() => {
    const { modes } = this.setup();
    return modes.includes(this.selectedMode()) ? this.selectedMode() : (modes[0] ?? 'video');
  });
  protected readonly script = computed(() => this.setup().scripts[this.mode()]);
  protected readonly recorded = computed(() => this.setup().recordVideo !== false);
  /** Phone calls are never filmed, so their script does not mention it. */
  protected readonly saysRecorded = computed(() => this.mode() === 'video' && this.recorded());
  protected readonly otherMode = computed<InterviewMode>(() => (this.mode() === 'video' ? 'phone' : 'video'));

  protected readonly newSkill = signal('');
  protected readonly previewing = signal(false);
  protected readonly saving = signal(false);

  protected change(changes: Partial<InterviewSetup>): void {
    this.setup.update((setup) => ({ ...setup, ...changes }));
  }

  protected changeScript(script: InterviewScript): void {
    const mode = this.mode();
    this.setup.update((setup) => ({ ...setup, scripts: { ...setup.scripts, [mode]: script } }));
  }

  protected changeCalling(changes: Partial<CallSettings>): void {
    this.setup.update((setup) => ({ ...setup, calling: { ...setup.calling, ...changes } }));
  }

  protected copyQuestions(): void {
    const source = this.otherMode();
    this.changeScript({ ...this.script(), questions: this.setup().scripts[source].questions });
    this.message.success(`Copied the questions from ${source}`);
  }

  protected toggleMode(mode: InterviewMode, checked: boolean): void {
    this.change({
      modes: this.modeOptions.map((option) => option.value).filter((value) => (value === mode ? checked : this.setup().modes.includes(value))),
    });
  }

  protected toggleCheck(value: string, checked: boolean): void {
    const current = this.setup().integrityChecks;
    this.change({ integrityChecks: checked ? [...current, value] : current.filter((item) => item !== value) });
  }

  protected editSkill(id: string, changes: Partial<InterviewSkill>): void {
    this.change({ skills: this.setup().skills.map((skill) => (skill.id === id ? { ...skill, ...changes } : skill)) });
  }

  protected removeSkill(id: string): void {
    this.setup.update((setup) => {
      const skills = setup.skills.filter((skill) => skill.id !== id);
      const moveQuestions = (script: InterviewScript): InterviewScript => ({
        ...script,
        questions: script.questions.map((question) => (question.skillId === id ? { ...question, skillId: skills[0].id } : question)),
      });
      return { ...setup, skills, scripts: { video: moveQuestions(setup.scripts.video), phone: moveQuestions(setup.scripts.phone) } };
    });
  }

  protected addSkill(): void {
    const name = this.newSkill().trim();
    if (this.helper.isEmpty(name)) {
      return;
    }
    const skill: InterviewSkill = { id: `skill-${Date.now()}`, name, description: 'Added by you', weight: 0 };
    this.change({ skills: [...this.setup().skills, skill] });
    this.newSkill.set('');
  }

  protected save(): void {
    const problem = this.findProblem();
    if (problem) {
      this.message.warning(problem);
      return;
    }
    const setup = this.setup();
    this.saving.set(true);
    this.jobService.saveInterviewSetup(setup).pipe(finalize(() => this.saving.set(false))).subscribe(() => {
      this.message.success('Interview saved');
      void this.router.navigate(['/admin/jobs', setup.jobId, 'flow']);
    });
  }

  private findProblem(): string | null {
    const setup = this.setup();
    if (!setup.modes.includes('video')) {
      return 'Turn on video. Phone calls are not connected yet';
    }
    for (const mode of setup.modes) {
      const problem = this.scriptProblem(setup.scripts[mode]);
      if (problem) {
        this.selectedMode.set(mode);
        return `${MODE_NAMES[mode]} script: ${problem}`;
      }
    }
    if (setup.modes.includes('phone') && setup.calling.fromHour >= setup.calling.toHour) {
      return 'The calling end time must be later than the start time';
    }
    return this.weight() === this.totalWeight
      ? null
      : `Skill weights must add up to ${this.totalWeight}%. They add up to ${this.weight()}% now.`;
  }

  private scriptProblem(script: InterviewScript): string | null {
    if (this.helper.isEmpty(script.greeting) || this.helper.isEmpty(script.closing)) {
      return 'write the opening and the closing';
    }
    if ([script.silenceReply, script.timeUpReply, script.candidateQuestionReply].some((reply) => this.helper.isEmpty(reply))) {
      return 'fill in what the AI says in each situation';
    }
    if (!script.questions.length) {
      return 'add at least one question';
    }
    const index = script.questions.findIndex(
      (question) =>
        this.helper.isEmpty(question.text) ||
        this.helper.isEmpty(question.expected) ||
        (question.followUp === 'mine' && this.helper.isEmpty(question.followUpText)),
    );
    return index < 0 ? null : `question ${index + 1} has an empty box`;
  }
}
