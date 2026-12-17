import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzTableModule } from 'ng-zorro-antd/table';
import { delay, of } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Plan } from '../../core/models/plan.model';
import { BillingService } from '../../core/services/billing.service';
import { CandidateService } from '../../core/services/candidate.service';
import { JobService } from '../../core/services/job.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';

const LIMITS: Record<string, [number | null, number, number]> = {
  starter: [2, 300, 25],
  growth: [10, 2000, 150],
  scale: [null, 10000, 600],
};

@Component({
  selector: 'app-billing',
  imports: [CurrencyPipe, DatePipe, NzButtonModule, NzIconModule, NzTableModule, DotLoader],
  templateUrl: './billing.component.html',
  styleUrl: './billing.component.scss',
})
export class Billing {
  private readonly billingService = inject(BillingService);
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly message = inject(NzMessageService);

  protected readonly plans = this.billingService.plans;
  protected readonly invoices = this.billingService.invoices;
  protected readonly currentPlan = signal('growth');
  protected readonly changing = signal<string | null>(null);

  protected readonly usage = computed(() => {
    const candidates = this.candidateService.candidates();
    const [jobs, tests, interviews] = LIMITS[this.currentPlan()];
    return [
      this.toUsage('Live jobs', this.jobService.jobs().filter((job) => job.status === 'live').length, jobs),
      this.toUsage('Assessments', candidates.length, tests),
      this.toUsage('AI interviews', candidates.filter((candidate) => candidate.interview).length, interviews),
    ];
  });

  protected choose(plan: Plan): void {
    this.changing.set(plan.id);
    of(true)
      .pipe(delay(ConstantExtension.MOCK_DELAY_MS))
      .subscribe(() => {
        this.currentPlan.set(plan.id);
        this.changing.set(null);
        this.message.success(`Demo only: plan changed to ${plan.name}. No payment was taken.`);
      });
  }

  private toUsage(label: string, used: number, limit: number | null) {
    return { label, used, limit, percent: limit ? Math.min((used / limit) * 100, 100) : 0 };
  }
}
