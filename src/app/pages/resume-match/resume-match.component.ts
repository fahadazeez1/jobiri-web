import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { finalize } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { JobService } from '../../core/services/job.service';
import { ResumeMatchService } from '../../core/services/resume-match.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { NextStep } from '../../shared/next-step/next-step.component';
import { ResumeResult } from '../../shared/resume-result/resume-result.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';

/** The candidate sends their resume once and sees how it compares with the job. */
@Component({
  selector: 'app-resume-match',
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, DotLoader, NextStep, ResumeResult, ScoreBadge],
  templateUrl: './resume-match.component.html',
  styleUrl: './resume-match.component.scss',
})
export class ResumeMatch {
  private readonly jobService = inject(JobService);
  private readonly resumeMatch = inject(ResumeMatchService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly maxText = ConstantExtension.MAX_RESUME_CHARS;
  protected readonly draft = this.applicationService.draft;
  protected readonly passMark = computed(() => this.jobService.passMark(this.jobId(), 'resume-match'));
  protected readonly text = signal('');
  protected readonly fileName = signal('');
  protected readonly error = signal('');
  protected readonly sending = signal(false);
  protected readonly result = computed(() => {
    const report = this.flow.candidate()?.resumeReport;
    return report ? { report, passed: report.score >= this.passMark() } : null;
  });

  protected write(text: string): void {
    this.text.set(text);
    this.error.set('');
  }

  protected async onFile(event: Event): Promise<void> {
    const field = event.target;
    const file = field instanceof HTMLInputElement ? field.files?.[0] : undefined;
    if (!file || !(field instanceof HTMLInputElement)) {
      return;
    }
    const text = file.name.toLowerCase().endsWith('.txt') ? await file.text() : null;
    field.value = '';
    if (text === null || text.length > this.maxText) {
      this.fileName.set('');
      this.error.set(text === null ? 'This prototype reads .txt files only. For a PDF or Word file, paste the text below' : 'This file is too long for a resume');
      return;
    }
    this.fileName.set(file.name);
    this.write(text);
  }

  protected fillSample(fits: boolean): void {
    const role = this.jobService.findJob(this.jobId())?.title ?? 'Associate';
    this.fileName.set('');
    this.write(this.resumeMatch.sampleFor(this.jobService.getResumeSetup(this.jobId()), this.draft().name, role, fits));
  }

  protected submit(): void {
    const text = this.text().trim();
    if (text.length < ConstantExtension.MIN_RESUME_CHARS) {
      this.error.set(text ? 'This looks too short. Add your skills and your work' : 'Add your resume first');
      return;
    }
    this.sending.set(true);
    this.candidateService.submitResume(this.draft(), text).pipe(finalize(() => this.sending.set(false))).subscribe((candidate) => this.applicationService.stepSent(candidate.id));
  }
}
