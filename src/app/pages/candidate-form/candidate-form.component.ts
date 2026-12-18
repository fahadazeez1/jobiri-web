import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';
import { FormValues } from '../../core/models/form-value.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { FormService } from '../../core/services/form.service';
import { JobService } from '../../core/services/job.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { FormFields } from '../../shared/form-fields/form-fields.component';

@Component({
  selector: 'app-candidate-form',
  imports: [NzButtonModule, DotLoader, FormFields],
  templateUrl: './candidate-form.component.html',
  styles: `
    .panel { max-width: 720px; margin: 0 auto; padding: 30px; }
    app-form-fields { margin: 26px 0; }
    @media (max-width: 520px) { .panel { padding: 22px 16px; } }
  `,
})
export class CandidateForm {
  private readonly router = inject(Router);
  private readonly message = inject(NzMessageService);
  private readonly jobService = inject(JobService);
  private readonly formService = inject(FormService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly questions = computed(() => this.jobService.getFormSetup(this.jobId()).questions);
  protected readonly draft = this.applicationService.draft;
  protected readonly values = signal<FormValues>({});
  protected readonly showErrors = signal(false);
  protected readonly sending = signal(false);

  protected fillSample(qualify: boolean): void {
    this.values.set(this.formService.sampleValues(this.questions(), qualify));
  }

  protected submit(): void {
    const questions = this.questions();
    this.showErrors.set(true);
    if (questions.some((question) => this.formService.isMissing(question, this.values()[question.id]))) {
      this.message.warning('Answer the questions marked in red');
      return;
    }
    this.sending.set(true);
    this.candidateService.submitForm(this.draft(), this.formService.toAnswers(questions, this.values())).pipe(finalize(() => this.sending.set(false))).subscribe((candidate) => {
      this.applicationService.stepSent(candidate.id);
      void this.router.navigate(['/apply', this.jobId(), this.flow.nextPage()]);
    });
  }
}
