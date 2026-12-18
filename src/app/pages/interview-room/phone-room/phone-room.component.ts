import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { finalize, switchMap, takeWhile } from 'rxjs';
import { PhoneCall } from '../../../core/models/phone-call.model';
import { errorText } from '../../../core/services/api-error.interceptor';
import { ApplicationFlowService } from '../../../core/services/application-flow.service';
import { ApplicationService } from '../../../core/services/application.service';
import { CandidateService } from '../../../core/services/candidate.service';
import { HelperService } from '../../../core/services/helper.service';
import { JobService } from '../../../core/services/job.service';
import { PhoneCallService } from '../../../core/services/phone-call.service';
import { CallHistory } from '../../../shared/call-history/call-history.component';
import { DotLoader } from '../../../shared/dot-loader/dot-loader.component';

interface Screen {
  title: string;
  text: string;
  /** Shows the "call me" button with this text. */
  button?: string;
}

/** The candidate's page when HR chose a phone interview. The AI calls as soon as it opens. */
@Component({
  selector: 'app-phone-room',
  imports: [NzButtonModule, NzIconModule, CallHistory, DotLoader],
  template: `
    <section class="panel">
      <span class="icon" [class.ringing]="busy()"><nz-icon nzType="phone" /></span>
      <div role="status">
        <h1>{{ screen().title }}</h1>
        <p class="muted">{{ screen().text }}</p>
      </div>
      @if (problem()) {
        <p class="warn" role="alert">{{ problem() }}</p>
      }
      @if (screen().button; as button) {
        <button nz-button nzType="primary" nzSize="large" [disabled]="asking()" (click)="callMe(true)">
          @if (asking()) {
            <app-dot-loader />
          } @else {
            {{ button }}
          }
        </button>
      }
      @if (calls().length) {
        <app-call-history [calls]="calls()" [forCandidate]="true" />
      }
      <ul>
        <li>An introduction and {{ script().questions.length }} main questions, up to {{ script().durationMinutes }} minutes.</li>
        <li>Find a quiet place with good signal, and keep your phone near you.</li>
        <li>You talk with an AI. It writes down and scores your answers. A person makes the final decision.</li>
        <li>The call is not recorded.</li>
      </ul>
    </section>
  `,
  styles: `
    .panel { max-width: 600px; margin: 0 auto; padding: 34px 30px; text-align: center; }
    .icon { display: inline-grid; place-items: center; width: 72px; height: 72px; margin-bottom: 18px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); font-size: 30px; }
    .ringing { animation: ring 1.2s infinite ease-out; }
    .warn { margin-top: 10px; color: var(--review); }
    button { margin-top: 16px; }
    app-call-history { margin-top: 26px; padding-top: 20px; border-top: 1px solid var(--line); }
    ul { margin: 18px 0 0; padding: 20px 0 0 20px; border-top: 1px solid var(--line); text-align: left; }
    li { margin: 6px 0; }
    @keyframes ring { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--brand) 45%, transparent); } to { box-shadow: 0 0 0 18px transparent; } }
    @media (max-width: 520px) { .panel { padding: 24px 16px; } }
    @media (prefers-reduced-motion: reduce) { .ringing { animation: none; } }
  `,
})
export class PhoneRoom implements OnInit {
  private readonly phoneCallService = inject(PhoneCallService);
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly helper = inject(HelperService);
  private readonly flow = inject(ApplicationFlowService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly draft = inject(ApplicationService).draft;

  readonly jobId = input.required<string>();
  readonly candidateId = input.required<string>();

  protected readonly script = computed(() => this.jobService.getInterviewSetup(this.jobId()).scripts.phone);
  protected readonly calls = signal<PhoneCall[]>([]);
  private readonly call = computed<PhoneCall | null>(() => this.calls()[0] ?? null);
  protected readonly asking = signal(false);
  protected readonly problem = signal('');
  protected readonly busy = computed(() => this.phoneCallService.isBusy(this.call()));
  protected readonly screen = computed<Screen>(() => this.toScreen(this.call()));

  ngOnInit(): void {
    this.callMe(false);
    this.phoneCallService
      .watch(this.candidateId())
      .pipe(
        takeWhile(([latest]) => latest?.status !== 'completed', true),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ next: (calls) => this.show(calls), complete: () => this.goOn() });
  }

  protected callMe(again: boolean): void {
    this.asking.set(true);
    this.problem.set('');
    this.phoneCallService
      .callOnArrival(this.candidateId(), again)
      .pipe(finalize(() => this.asking.set(false)), takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (call) => this.calls.update((calls) => this.phoneCallService.withCall(calls, call)), error: (error: unknown) => this.problem.set(errorText(error)) });
  }

  private show(calls: PhoneCall[]): void {
    this.calls.set(calls.length ? calls : this.calls());
    if (this.busy()) {
      this.problem.set('');
    }
  }

  /** Shows the result page as soon as the answers are scored. */
  private goOn(): void {
    if (this.call()?.status !== 'completed') {
      return;
    }
    this.candidateService
      .loadOne(this.candidateId())
      .pipe(switchMap(() => this.router.navigate(['/apply', this.jobId(), this.flow.nextPage()])))
      .subscribe();
  }

  private toScreen(call: PhoneCall | null): Screen {
    const phone = this.flow.candidate()?.phone ?? this.draft().phone;
    if (!call) {
      return this.problem()
        ? { title: 'We could not call you', text: `We tried to call ${phone}.`, button: 'Try again' }
        : { title: 'Your phone interview', text: `We are getting ready to call ${phone}.` };
    }
    const when = call.retryAt ? this.helper.formatWhen(call.retryAt) : '';
    switch (call.status) {
      case 'waiting':
        return { title: 'We are calling you now', text: `Please answer the call on ${phone}. An AI interviewer will talk with you.` };
      case 'live':
        return { title: 'You are in your interview', text: 'Talk on your phone. You can leave this page open.' };
      case 'scoring':
      case 'completed':
        return { title: 'Thank you, your interview is over', text: 'Your answers are being scored. This usually takes less than a minute.' };
      case 'failed':
        return when
          ? { title: 'Are you ready for your interview?', text: `We can call ${phone} now. If you do nothing, we will call on ${when}.`, button: 'Call me now' }
          : { title: 'The call did not work', text: 'This was a problem on our side.', button: 'Call me again' };
      case 'interrupted':
        return {
          title: call.talkSeconds ? 'The call was cut' : 'We could not reach you',
          text: when ? `We will call ${phone} again on ${when}. You can also ask for the call now.` : 'Your interview is not complete yet. We can call you again.',
          button: 'Call me now',
        };
    }
  }
}
