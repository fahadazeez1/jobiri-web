import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { sampleAnswer } from '../../core/data/mock-candidates';
import { InterviewMode } from '../../core/models/interview-result.model';
import { TranscriptLine } from '../../core/models/transcript-line.model';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { InterviewScriptService } from '../../core/services/interview-script.service';
import { JobService } from '../../core/services/job.service';
import { VoiceService } from '../../core/services/voice.service';

type Phase = 'setup' | 'live' | 'done';
type Speaker = 'ai' | 'candidate' | 'none';

const WORD_DELAY_MS = 110;
const PAUSE_MS = 900;

@Component({
  selector: 'app-interview-room',
  imports: [RouterLink, NzButtonModule, NzIconModule],
  templateUrl: './interview-room.component.html',
  styleUrl: './interview-room.component.scss',
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
})
export class InterviewRoom {
  private readonly router = inject(Router);
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly helper = inject(HelperService);
  private readonly scriptService = inject(InterviewScriptService);
  private readonly voice = inject(VoiceService);
  private readonly flow = inject(ApplicationFlowService);

  readonly jobId = input.required<string>();

  private readonly selfView = viewChild<ElementRef<HTMLVideoElement>>('selfView');
  private readonly transcriptEnd = viewChild<ElementRef<HTMLElement>>('transcriptEnd');

  protected readonly draft = this.applicationService.draft;
  protected readonly setup = computed(() => this.jobService.getInterviewSetup(this.jobId()));
  protected readonly phase = signal<Phase>('setup');
  protected readonly mode = signal<InterviewMode>('video');
  protected readonly script = computed(() => this.setup().scripts[this.mode()]);
  protected readonly answerLimit = signal<number | null>(null);
  protected readonly stream = signal<MediaStream | null>(null);
  protected readonly deviceError = signal('');
  protected readonly voiceOn = signal(true);
  protected readonly speaker = signal<Speaker>('none');
  protected readonly lines = signal<TranscriptLine[]>([]);
  protected readonly questionNumber = signal(0);
  protected readonly seconds = signal(0);
  protected readonly elapsed = computed(() => this.helper.formatTime(this.seconds()));
  protected readonly status = computed(() => {
    const labels: Record<Speaker, string> = { ai: 'AI is speaking', candidate: 'Listening to you', none: 'One moment' };
    return labels[this.speaker()];
  });

  private stopped = false;

  constructor() {
    effect(() => {
      const modes = this.setup().modes;
      if (!modes.includes(untracked(this.mode))) {
        this.mode.set(modes[0]);
      }
    });
    effect(() => {
      const video = this.selfView()?.nativeElement;
      if (video) {
        video.srcObject = this.stream();
      }
    });
    effect(() => {
      this.lines();
      this.transcriptEnd()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
    const timer = setInterval(() => {
      if (this.phase() === 'live') {
        this.seconds.update((seconds) => seconds + 1);
      }
    }, 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.stop();
    });
  }

  protected async turnOnCamera(): Promise<void> {
    this.deviceError.set('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (this.stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream.set(stream);
    } catch {
      this.deviceError.set('We could not use your camera and microphone. Allow them in your browser, or continue without them in this prototype.');
    }
  }

  /** Says each line of HR's script in order, and waits for an answer after every question. */
  protected async start(): Promise<void> {
    this.phase.set('live');
    const jobTitle = this.jobService.findJob(this.jobId())?.title ?? '';
    for (const line of this.scriptService.buildLines(this.script(), this.draft().name, jobTitle)) {
      if (this.stopped) {
        return;
      }
      if (line.kind === 'question') {
        this.questionNumber.update((number) => number + 1);
      }
      this.answerLimit.set(line.answerSeconds);
      await this.say(line.text);
      if (line.answerSeconds) {
        await this.answer(sampleAnswer(line.text));
      }
    }
    this.finish();
  }

  protected finish(): void {
    if (this.phase() !== 'live') {
      return;
    }
    this.stop();
    this.phase.set('done');
    const candidateId = this.draft().candidateId;
    if (candidateId) {
      this.candidateService.finishInterview(candidateId, this.mode(), this.seconds(), this.draft().tabSwitches);
    }
    this.applicationService.update({ tabSwitches: 0 });
    void this.router.navigate(['/apply', this.jobId(), this.flow.nextPage()]);
  }

  protected toggleVoice(): void {
    this.voiceOn.update((on) => !on);
    if (!this.voiceOn()) {
      this.voice.stop();
    }
  }

  protected onVisibilityChange(): void {
    if (document.hidden && this.phase() === 'live') {
      this.applicationService.update({ tabSwitches: this.draft().tabSwitches + 1 });
    }
  }

  private async say(text: string): Promise<void> {
    if (this.stopped) {
      return;
    }
    this.speaker.set('ai');
    this.lines.update((lines) => [...lines, { speaker: 'ai', text }]);
    const readingTime = text.split(' ').length * WORD_DELAY_MS * 2;
    if (this.voiceOn()) {
      await this.voice.speak(text, this.script(), readingTime);
    } else {
      await this.voice.wait(readingTime);
    }
    this.speaker.set('none');
    await this.voice.wait(PAUSE_MS);
  }

  /** Types a sample answer, as live speech-to-text would. */
  private async answer(text: string): Promise<void> {
    if (this.stopped) {
      return;
    }
    this.speaker.set('candidate');
    const words = text.split(' ');
    this.lines.update((lines) => [...lines, { speaker: 'candidate', text: '' }]);
    for (let count = 1; count <= words.length && !this.stopped; count++) {
      const spoken = words.slice(0, count).join(' ');
      this.lines.update((lines) => [...lines.slice(0, -1), { speaker: 'candidate', text: spoken }]);
      await this.voice.wait(WORD_DELAY_MS);
    }
    this.speaker.set('none');
    await this.voice.wait(PAUSE_MS);
  }

  private stop(): void {
    this.stopped = true;
    this.voice.stop();
    this.stream()?.getTracks().forEach((track) => track.stop());
  }
}
