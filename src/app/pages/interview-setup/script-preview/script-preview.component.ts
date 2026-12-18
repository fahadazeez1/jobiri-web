import { Component, OnDestroy, computed, inject, input, model, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { InterviewMode } from '../../../core/models/interview-result.model';
import { InterviewScript } from '../../../core/models/interview-script.model';
import { ScriptLineKind } from '../../../core/models/script-line.model';
import { InterviewScriptService } from '../../../core/services/interview-script.service';
import { VoiceService } from '../../../core/services/voice.service';

const PREVIEW_NAME = 'Riya';
const FALLBACK_MS = 1500;
const LABELS: Record<ScriptLineKind, string> = {
  greeting: 'Opening',
  notice: 'Always said',
  intro: 'Always asked first',
  question: 'Question',
  'follow-up': 'Your follow-up',
  'ai-follow-up': "AI's own follow-up (example)",
  closing: 'Closing',
};

@Component({
  selector: 'app-script-preview',
  imports: [NzButtonModule, NzIconModule, NzModalModule],
  template: `
    <nz-modal [nzVisible]="visible()" [nzTitle]="title()" [nzFooter]="null" [nzWidth]="640" (nzOnCancel)="close()">
      <ng-container *nzModalContent>
        <div class="top">
          <p class="muted">Every line the AI says, in order, to a candidate named Riya.</p>
          <button nz-button (click)="playing() === null ? play() : stop()">
            <nz-icon [nzType]="playing() === null ? 'sound' : 'pause'" />{{ playing() === null ? 'Listen' : 'Stop' }}
          </button>
        </div>
        <ol>
          @for (line of lines(); track $index) {
            <li [class.now]="playing() === $index">
              <small [class.ai]="line.kind === 'ai-follow-up'">{{ labels[line.kind] }}</small>
              <p>{{ line.text }}</p>
              @if (line.answerSeconds) {
                <span class="muted small">Waits up to {{ line.answerSeconds }} seconds for the answer</span>
              }
            </li>
          }
        </ol>
      </ng-container>
    </nz-modal>
  `,
  styles: `
    .top { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 10px; }
    ol { max-height: 60vh; overflow-y: auto; padding: 0; list-style: none; }
    li { padding: 11px 14px; border-top: 1px solid var(--line); }
    li.now { border-radius: 2px; background: var(--brand-soft); }
    li small { color: var(--brand); font-size: 13px; font-weight: 600; }
    li small.ai { color: var(--review); }
  `,
})
export class ScriptPreview implements OnDestroy {
  private readonly scripts = inject(InterviewScriptService);
  private readonly voice = inject(VoiceService);

  readonly visible = model.required<boolean>();
  readonly script = input.required<InterviewScript>();
  readonly mode = input.required<InterviewMode>();
  readonly jobTitle = input.required<string>();
  readonly recorded = input.required<boolean>();

  protected readonly labels = LABELS;
  protected readonly title = computed(() => (this.mode() === 'video' ? 'Video interview script' : 'Phone interview script'));
  protected readonly lines = computed(() => this.scripts.buildLines(this.script(), PREVIEW_NAME, this.jobTitle(), this.recorded()));
  protected readonly playing = signal<number | null>(null);
  private run = 0;

  ngOnDestroy(): void {
    this.stop();
  }

  protected async play(): Promise<void> {
    const run = ++this.run;
    for (const [index, line] of this.lines().entries()) {
      if (run !== this.run) {
        return;
      }
      this.playing.set(index);
      await this.voice.speak(line.text, this.script(), FALLBACK_MS);
    }
    if (run === this.run) {
      this.playing.set(null);
    }
  }

  protected stop(): void {
    this.run++;
    this.voice.stop();
    this.playing.set(null);
  }

  protected close(): void {
    this.stop();
    this.visible.set(false);
  }
}
