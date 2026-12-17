import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ApplyPage } from '../../core/models/apply-page.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { JobService } from '../../core/services/job.service';

const LABELS: Record<ApplyPage, string> = {
  verify: 'Verify', form: 'Form', resume: 'Resume', assessment: 'Test', coding: 'Coding', details: 'Details', interview: 'Interview', status: 'Result',
};

@Component({
  selector: 'app-candidate-layout',
  imports: [RouterLink, RouterOutlet],
  templateUrl: './candidate-layout.component.html',
  styleUrl: './candidate-layout.component.scss',
})
export class CandidateLayout {
  private readonly jobService = inject(JobService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly job = computed(() => this.jobService.findJob(this.jobId()));
  private readonly page = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.readPage()),
    ),
    { initialValue: this.readPage() },
  );
  protected readonly applying = computed(() => !!this.page());
  /** Built from HR's own flow, in HR's order. */
  protected readonly steps = computed(() => {
    const pages: ApplyPage[] = ['verify', ...this.flow.pages(), 'status'];
    return pages.map((page) => {
      const failed = page === this.flow.failedPage();
      return { label: LABELS[page], failed, done: !failed && page !== this.page() && this.flow.isDone(page), current: page === this.page() };
    });
  });

  private readPage(): ApplyPage | null {
    return (this.route.snapshot.firstChild?.data['page'] as ApplyPage | undefined) ?? null;
  }
}
