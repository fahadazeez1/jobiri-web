import { Component, computed, inject, input } from '@angular/core';
import { InterviewStatus } from '../../core/models/interview-access.model';
import { PhoneCall } from '../../core/models/phone-call.model';
import { HelperService } from '../../core/services/helper.service';

interface Row {
  id: string;
  when: string;
  text: string;
  note: string;
  tone: 'pass' | 'review' | 'neutral';
}

const NOW: Partial<Record<InterviewStatus, string>> = { waiting: 'Calling now', live: 'Talking now', scoring: 'The call is over. Scoring the answers' };

/** When the AI called, and what happened in each call. */
@Component({
  selector: 'app-call-history',
  template: `
    <h3>Call history</h3>
    <ul>
      @for (row of rows(); track row.id) {
        <li>
          <i [class]="row.tone"></i>
          <div>
            <strong>{{ row.when }}</strong>
            <span>{{ row.text }}</span>
            @if (row.note) {
              <small>{{ row.note }}</small>
            }
          </div>
        </li>
      }
    </ul>
  `,
  styles: `
    :host { display: block; text-align: left; }
    h3 { margin: 0 0 10px; font-size: 14px; font-weight: 600; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; gap: 12px; padding: 8px 0; }
    i { flex: none; width: 9px; height: 9px; margin-top: 7px; border-radius: 50%; background: var(--ink-soft); }
    i.pass { background: var(--pass); }
    i.review { background: var(--review); }
    strong, span, small { display: block; }
    strong { font-weight: 600; }
    small { color: var(--ink-soft); }
  `,
})
export class CallHistory {
  private readonly helper = inject(HelperService);

  readonly calls = input.required<PhoneCall[]>();
  /** The candidate gets simpler words, without HR's notes. */
  readonly forCandidate = input(false);

  protected readonly rows = computed<Row[]>(() =>
    this.calls().map((call) => ({
      id: call.interviewId,
      when: this.helper.formatWhen(call.createdAt),
      text: this.forCandidate() ? this.candidateText(call) : this.hrText(call),
      note: this.note(call),
      tone: call.status === 'completed' ? 'pass' : call.status === 'interrupted' || call.status === 'failed' ? 'review' : 'neutral',
    })),
  );

  private hrText(call: PhoneCall): string {
    if (call.notCalled) {
      return 'The AI did not call yet, because it was outside the calling hours';
    }
    if (call.status === 'completed') {
      return 'The AI called and finished the interview';
    }
    return NOW[call.status] ?? `The AI called. ${call.problem ?? 'The call ended early'}`;
  }

  private candidateText(call: PhoneCall): string {
    if (call.notCalled) {
      return 'We did not call you yet, because it was outside our calling hours';
    }
    if (call.status === 'completed') {
      return 'We called you, and you finished the interview';
    }
    if (call.status === 'failed') {
      return 'The call did not go through';
    }
    return NOW[call.status] ?? (call.talkSeconds ? 'We called you, and the call was cut before the end' : 'We called you, but could not reach you');
  }

  private note(call: PhoneCall): string {
    const talked = call.talkSeconds ? `Talked for ${this.helper.formatTime(call.talkSeconds)}` : '';
    const words = call.lastWords && call.status === 'interrupted' && !this.forCandidate() ? `Last words: “${call.lastWords}”` : '';
    return [talked, words].filter(Boolean).join('. ');
  }
}
