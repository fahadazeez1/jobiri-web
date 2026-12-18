import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ResumeSetup } from '../../core/models/resume-setup.model';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { ResumeMatchService } from '../../core/services/resume-match.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { ResumeResult } from '../../shared/resume-result/resume-result.component';

@Component({
  selector: 'app-resume-setup',
  imports: [FormsModule, RouterLink, NzButtonModule, NzInputModule, NzInputNumberModule, NzSelectModule, DotLoader, ResumeResult],
  templateUrl: './resume-setup.component.html',
  styleUrl: './resume-setup.component.scss',
})
export class ResumeSetupPage {
  private readonly jobService = inject(JobService);
  private readonly resumeMatch = inject(ResumeMatchService);
  private readonly helper = inject(HelperService);
  private readonly message = inject(NzMessageService);
  private readonly router = inject(Router);

  readonly jobId = input.required<string>();

  protected readonly maxTagCount = ConstantExtension.MAX_TAG_COUNT;
  protected readonly maxText = ConstantExtension.MAX_RESUME_CHARS;
  private readonly skills = inject(MasterLookupService).getLookup('skill');
  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  protected readonly setup = linkedSignal<ResumeSetup>(() => this.jobService.getResumeSetup(this.jobId()));
  protected readonly passMark = computed(() => this.jobService.passMark(this.jobId(), 'resume-match'));
  protected readonly shares = computed(() => this.resumeMatch.shares(this.setup()));
  protected readonly mainOptions = computed(() => this.skills.filter(({ value }) => !this.setup().goodSkills.includes(value)));
  protected readonly goodOptions = computed(() => this.skills.filter(({ value }) => !this.setup().mainSkills.includes(value)));
  protected readonly saving = signal(false);

  protected readonly tryText = signal('');
  protected readonly tryReport = computed(() => {
    const report = this.helper.isEmpty(this.tryText()) ? null : this.resumeMatch.match(this.tryText(), this.setup());
    return report && { report, passed: report.score >= this.passMark() };
  });

  /** A skill counts once, so adding it to one list takes it out of the other. */
  protected setMain(values: string[]): void {
    const mainSkills = this.clean(values);
    this.setup.update((setup) => ({ ...setup, mainSkills, goodSkills: setup.goodSkills.filter((skill) => !mainSkills.includes(skill)) }));
  }

  protected setGood(values: string[]): void {
    const goodSkills = this.clean(values);
    this.setup.update((setup) => ({ ...setup, goodSkills, mainSkills: setup.mainSkills.filter((skill) => !goodSkills.includes(skill)) }));
  }

  protected setYears(minYears: number | null): void {
    this.setup.update((setup) => ({ ...setup, minYears: minYears ?? 0 }));
  }

  protected trySample(fits: boolean): void {
    this.tryText.set(this.resumeMatch.sampleFor(this.setup(), 'Sample Person', this.job()?.title ?? 'Associate', fits));
  }

  protected save(): void {
    if (!this.setup().mainSkills.length) {
      this.message.warning('Add at least one main skill');
      return;
    }
    this.saving.set(true);
    this.jobService.saveResumeSetup(this.setup()).pipe(finalize(() => this.saving.set(false))).subscribe(() => {
      this.message.success('Resume match saved');
      void this.router.navigate(['/admin/jobs', this.jobId(), 'flow']);
    });
  }

  private clean(values: string[]): string[] {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  }
}
