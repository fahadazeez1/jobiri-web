import { Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';

const BYTES_PER_MB = 1024 * 1024;

@Component({
  selector: 'app-application-form',
  imports: [
    ReactiveFormsModule, RouterLink, NzButtonModule, NzCheckboxModule, NzFormModule, NzIconModule,
    NzInputModule, NzInputNumberModule, NzSelectModule, DotLoader,
  ],
  templateUrl: './application-form.component.html',
  styleUrl: './application-form.component.scss',
})
export class ApplicationForm {
  private readonly router = inject(Router);
  private readonly helper = inject(HelperService);
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly masterLookupService = inject(MasterLookupService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly maxTagCount = ConstantExtension.MAX_TAG_COUNT;
  protected readonly maxResumeMb = ConstantExtension.MAX_RESUME_MB;
  protected readonly skills = this.masterLookupService.getLookup('skill');
  protected readonly noticePeriods = this.masterLookupService.getLookup('noticePeriod');
  protected readonly draft = this.applicationService.draft;
  protected readonly hasInterview = computed(() => this.jobService.hasStep(this.jobId(), 'ai-interview'));
  protected readonly recordingText = computed(() => {
    if (this.hasInterview() && this.jobService.interviewMode(this.jobId()) === 'phone') {
      return `The AI calls me on ${this.draft().phone} as soon as I continue. The call is not recorded.`;
    }
    const video = this.jobService.recordsVideo(this.jobId()) ? 'The interview is recorded, and the hiring team can watch the video and hear my voice.' : '';
    const screen = this.jobService.recordsScreen(this.jobId()) ? 'I share my whole screen, and the hiring team can watch it later.' : '';
    return [video, screen].filter(Boolean).join(' ') || 'The interview is not recorded.';
  });
  protected readonly loading = signal(false);
  protected readonly resumeError = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    city: ['', [Validators.required]],
    currentRole: ['', [Validators.required]],
    experienceYears: [2, [Validators.required]],
    noticePeriod: ['30 days', [Validators.required]],
    expectedCtc: [null as number | null, [Validators.required]],
    skills: [[] as string[], [Validators.required]],
    resume: ['', [Validators.required]],
    consent: [false, [Validators.requiredTrue]],
  });

  /** Set when the resume step already has their resume. */
  protected readonly resumeReport = this.flow.candidate()?.resumeReport ?? null;

  constructor() {
    if (this.resumeReport) {
      const found = new Set([...this.resumeReport.mainFound, ...this.resumeReport.goodFound]);
      this.form.controls.resume.disable();
      this.form.controls.skills.setValue(this.skills.map(({ value }) => value).filter((skill) => found.has(skill)));
      this.form.controls.experienceYears.setValue(Math.floor(this.resumeReport.years ?? 0));
    }
  }

  protected fillSample(): void {
    const job = this.jobService.findJob(this.jobId());
    this.resumeError.set('');
    this.form.setValue({
      city: 'Bengaluru',
      currentRole: `${job?.title ?? 'Associate'} at CloudNest`,
      experienceYears: 3,
      noticePeriod: '30 days',
      expectedCtc: 12,
      skills: job?.skills ?? [],
      resume: `${this.helper.toSlug(this.draft().name)}-resume.pdf`,
      consent: true,
    });
  }

  protected onFile(event: Event): void {
    const file = event.target instanceof HTMLInputElement ? event.target.files?.[0] : undefined;
    if (!file) {
      return;
    }
    const isPdf = file.type === 'application/pdf';
    const isSmall = file.size <= this.maxResumeMb * BYTES_PER_MB;
    this.resumeError.set(isPdf && isSmall ? '' : `Choose a PDF smaller than ${this.maxResumeMb} MB`);
    this.form.controls.resume.setValue(isPdf && isSmall ? file.name : '');
  }

  protected submit(): void {
    const candidateId = this.draft().candidateId;
    if (this.form.invalid || !candidateId) {
      this.helper.showErrors(this.form);
      if (this.form.controls.resume.invalid) {
        this.resumeError.set('Add your resume');
      }
      return;
    }
    const { city, currentRole, experienceYears, noticePeriod, expectedCtc, skills } = this.form.getRawValue();
    this.loading.set(true);
    this.candidateService
      .saveDetails(candidateId, { city, currentRole, experienceYears, noticePeriod, expectedCtc, skills, phone: this.draft().phone })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe(() => void this.router.navigate(['/apply', this.jobId(), this.flow.nextPage()]));
  }
}
