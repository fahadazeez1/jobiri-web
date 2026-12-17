import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ApplyPage } from '../../core/models/apply-page.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { HelperService } from '../../core/services/helper.service';
import { ApplicationService } from '../../core/services/application.service';

const LABELS: Record<ApplyPage, string> = {
  verify: 'Start from the beginning', form: 'Fill in the form', resume: 'Add my resume', assessment: 'Go to the test', coding: 'Go to the coding test',
  details: 'Add my details', interview: 'Go to the AI interview', status: 'See my application',
};

/** The one button that moves a candidate on. It only ever points at the step they are allowed to take. */
@Component({
  selector: 'app-next-step',
  imports: [RouterLink, NzButtonModule],
  template: `
    @if (waiting(); as text) {
      <p>{{ text }}</p>
    }
    <a nz-button nzType="primary" nzSize="large" [routerLink]="['/apply', jobId(), page()]">{{ label() }}</a>
  `,
  styles: `
    :host { display: block; }
    p { margin-bottom: 14px; }
  `,
})
export class NextStep {
  private readonly draft = inject(ApplicationService).draft;
  private readonly flow = inject(ApplicationFlowService);
  private readonly helper = inject(HelperService);
  protected readonly page = this.flow.nextPage;
  protected readonly waiting = computed(() => {
    const invite = this.flow.waitingInvite();
    return invite ? `We'll email your link to ${invite.stepName} on ${this.helper.formatWhen(invite.sendAt)}.` : '';
  });
  protected readonly jobId = computed(() => this.draft().jobId);
  protected readonly label = computed(() => LABELS[this.page()]);
}
