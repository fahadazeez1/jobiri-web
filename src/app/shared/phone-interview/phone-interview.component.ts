import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { finalize, switchMap, takeWhile } from 'rxjs';
import { Candidate } from '../../core/models/candidate.model';
import { InterviewStatus } from '../../core/models/interview-access.model';
import { PhoneCall } from '../../core/models/phone-call.model';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { PhoneCallService } from '../../core/services/phone-call.service';
import { CallHistory } from '../call-history/call-history.component';
import { DotLoader } from '../dot-loader/dot-loader.component';

const TITLES: Record<InterviewStatus, string> = {
  waiting: 'Calling now…',
  live: 'The AI is talking with them',
  scoring: 'The call is over. The AI is scoring the answers',
  completed: 'The phone interview is done',
  interrupted: 'The last call has no result',
  failed: 'The last call did not work',
};

/** Lets HR start the AI interview by phone, and shows what happens in the call. */
@Component({
  selector: 'app-phone-interview',
  imports: [FormsModule, NzButtonModule, NzIconModule, NzInputModule, NzModalModule, CallHistory, DotLoader],
  template: `
    @if (canCall() || calls().length) {
      <section class="panel">
        <div class="now">
          <span class="icon" [class.ringing]="busy()"><nz-icon nzType="phone" /></span>
          <div class="text" aria-live="polite">
            <strong>{{ title() }}</strong>
            <p class="muted small">{{ detail() }}</p>
          </div>
          @if (canCall() && !busy()) {
            <button nz-button nzType="primary" (click)="asking.set(true)"><nz-icon nzType="phone" />{{ callButton() }}</button>
          }
        </div>
        @if (calls().length) {
          <app-call-history [calls]="calls()" />
        }
      </section>
    }

    <nz-modal [nzVisible]="asking()" [nzTitle]="'Call ' + candidate().name + ' now?'" [nzFooter]="null" (nzOnCancel)="asking.set(false)">
      <ng-container *nzModalContent>
        <p>The AI rings this number right away, even outside your calling hours, and does the interview with your phone script.</p>
        <label><span>Mobile number</span><input nz-input type="tel" [(ngModel)]="phone" placeholder="+91 98765 43210" /></label>
        <div class="actions end">
          <button nz-button (click)="asking.set(false)">Cancel</button>
          <button nz-button nzType="primary" [disabled]="starting() || !phone().trim()" (click)="start()">
            @if (starting()) {
              <app-dot-loader />
            } @else {
              Call now
            }
          </button>
        </div>
      </ng-container>
    </nz-modal>
  `,
  styles: `
    .panel { margin-bottom: 16px; }
    .now { display: flex; align-items: center; gap: 14px; }
    app-call-history { margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--line); }
    .text { flex: 1; min-width: 0; }
    .text p { margin: 2px 0 0; }
    .icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); font-size: 19px; }
    .ringing { animation: ring 1.2s infinite ease-out; }
    label { display: grid; gap: 4px; margin-top: 16px; }
    label > span { font-size: 13px; font-weight: 500; }
    .end { justify-content: flex-end; margin-top: 20px; }
    @keyframes ring { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--brand) 45%, transparent); } to { box-shadow: 0 0 0 12px transparent; } }
    @media (max-width: 520px) { .now { flex-wrap: wrap; } }
    @media (prefers-reduced-motion: reduce) { .ringing { animation: none; } }
  `,
})
export class PhoneInterview {
  private readonly phoneCallService = inject(PhoneCallService);
  private readonly candidateService = inject(CandidateService);
  private readonly helper = inject(HelperService);

  readonly candidate = input.required<Candidate>();
  /** False when their interview is not open. Then only the history shows. */
  readonly canCall = input(false);

  private readonly candidateId = computed(() => this.candidate().id);
  protected readonly calls = signal<PhoneCall[]>([]);
  protected readonly call = computed<PhoneCall | null>(() => this.calls()[0] ?? null);
  protected readonly asking = signal(false);
  protected readonly starting = signal(false);
  protected readonly phone = linkedSignal(() => this.candidate().phone);

  protected readonly busy = computed(() => this.phoneCallService.isBusy(this.call()));
  protected readonly callButton = computed(() => {
    const call = this.call();
    if (call?.notCalled) {
      return 'Call now';
    }
    return call ? 'Call again' : 'Call with AI';
  });
  protected readonly title = computed(() => {
    const call = this.call();
    if (call?.status === 'failed' && call.retryAt) {
      return 'A call is planned';
    }
    return call ? TITLES[call.status] : 'Interview by phone';
  });
  protected readonly detail = computed(() => {
    const call = this.call();
    if (!call) {
      return 'The AI calls the candidate, asks your phone questions and scores the answers.';
    }
    if (call.status === 'completed') {
      return 'The scores are on this page.';
    }
    if (this.busy()) {
      return 'You can leave this page. The call goes on.';
    }
    const again = call.retryAt ? ` The AI will call ${call.notCalled ? '' : 'again '}on ${this.helper.formatWhen(call.retryAt)}.` : '';
    return `${call.problem ?? 'The call ended early'}.${again}`.replace('..', '.');
  });

  constructor() {
    // Keeps checking, because the AI also calls again by itself.
    toObservable(this.candidateId)
      .pipe(
        switchMap((id) => {
          this.calls.set([]);
          return this.phoneCallService.watch(id).pipe(takeWhile(([latest]) => this.canCall() || this.phoneCallService.isBusy(latest ?? null), true));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((calls) => this.show(calls));
  }

  protected start(): void {
    this.starting.set(true);
    this.phoneCallService
      .call(this.candidateId(), this.phone())
      .pipe(finalize(() => this.starting.set(false)))
      .subscribe((call) => {
        this.calls.update((calls) => this.phoneCallService.withCall(calls, call));
        this.asking.set(false);
      });
  }

  private show(calls: PhoneCall[]): void {
    const justDone = this.busy() && calls[0]?.status === 'completed';
    this.calls.set(calls);
    if (justDone) {
      this.candidateService.load().subscribe();
    }
  }
}
