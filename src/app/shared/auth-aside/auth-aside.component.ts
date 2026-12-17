import { Component, inject } from '@angular/core';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { CandidateService } from '../../core/services/candidate.service';
import { Brand } from '../brand/brand.component';
import { FlowRibbon } from '../flow-ribbon/flow-ribbon.component';

/** The left side of the log in and register pages. */
@Component({
  selector: 'app-auth-aside',
  imports: [Brand, FlowRibbon],
  template: `
    <app-brand />
    <div>
      <h2>Hundreds apply. Meet the few who fit.</h2>
      <p>Java Developer at {{ organisation }}, from sample data</p>
      <app-flow-ribbon [stages]="stages" />
    </div>
    <p class="foot">The AI recommends. A person always decides.</p>
  `,
  styles: `
    :host { display: flex; flex-direction: column; justify-content: space-between; gap: 40px; padding: 36px 48px; border-right: 1px solid #eceff5; background: var(--brand-soft); color: var(--ink-soft); }
    h2 { max-width: 16ch; font-size: 36px; line-height: 1.2; }
    p { margin: 14px 0 34px; }
    .foot { margin: 0; }
    @media (max-width: 900px) { :host { display: none; } }
  `,
})
export class AuthAside {
  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly stages = inject(CandidateService).stageCounts(ConstantExtension.DEFAULT_JOB_ID);
}
