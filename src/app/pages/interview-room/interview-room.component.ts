import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { EMPTY, Observable, Subscription, catchError, filter, firstValueFrom, merge, retry, switchMap, takeWhile, timer } from 'rxjs';
import { InterviewStatus } from '../../core/models/interview-access.model';
import { InterviewEvent } from '../../core/models/interview-event.model';
import { errorText } from '../../core/services/api-error.interceptor';
import { ApplicationFlowService } from '../../core/services/application-flow.service';
import { ApplicationService } from '../../core/services/application.service';
import { AttentionCheckService } from '../../core/services/attention-check.service';
import { CandidateService } from '../../core/services/candidate.service';
import { FaceCheckService, SECONDS_TO_NOTICE } from '../../core/services/face-check.service';
import { HelperService } from '../../core/services/helper.service';
import { InterviewRecorderService } from '../../core/services/interview-recorder.service';
import { InterviewCallService, Speaker } from '../../core/services/interview-call.service';
import { JobService } from '../../core/services/job.service';
import { ScreenRecorderService } from '../../core/services/screen-recorder.service';
import { WindowCheckService } from '../../core/services/window-check.service';
import { DotLoader } from '../../shared/dot-loader/dot-loader.component';
import { PhoneRoom } from './phone-room/phone-room.component';

type Phase = 'setup' | 'live' | 'scoring' | 'problem';

const JOIN_LIMIT_MS = 30_000;
const CHECK_EVERY_MS = 2000;
const SCORING_LIMIT_SECONDS = 150;
const STATUS_LABELS: Record<Speaker, string> = { ai: 'AI is speaking', candidate: 'Listening to you', none: 'One moment' };
const FINAL: ReadonlySet<InterviewStatus> = new Set(['completed', 'interrupted', 'failed']);

/** The cheating checks HR can turn on, in the candidate's words. */
const CHECK_TEXTS: Record<string, string> = {
  'tab-switch': 'leaving this window',
  'multiple-faces': 'no face or more than one face on camera',
  'looking-away': 'looking away from the screen often or for long',
  'phone-visible': 'a phone in view',
  'second-screen': 'a second screen',
  'copy-paste': 'copying text',
  'second-voice': 'a second voice',
};

const NO_INTERVIEWER = 'The AI interviewer did not join. Check that the interview agent is running, then try again.';
const NO_MICROPHONE = 'We could not use your microphone. Allow it in your browser, then try again.';
const NO_CONNECTION = 'We could not connect to the interview. Check your internet connection, then try again.';
const NOT_SCORED = 'Your interview stopped before it could be scored. You can start it again.';
const SLOW_SCORING = 'Scoring is taking longer than usual. Refresh this page in a few minutes to see where you are.';

@Component({
  selector: 'app-interview-room',
  imports: [RouterLink, NzButtonModule, NzIconModule, NzPopconfirmModule, DotLoader, PhoneRoom],
  templateUrl: './interview-room.component.html',
  styleUrl: './interview-room.component.scss',
  providers: [InterviewCallService],
  host: {
    '(window:beforeunload)': 'onBeforeUnload($event)',
  },
})
export class InterviewRoom {
  private readonly router = inject(Router);
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly applicationService = inject(ApplicationService);
  private readonly helper = inject(HelperService);
  private readonly flow = inject(ApplicationFlowService);
  private readonly recorder = inject(InterviewRecorderService);
  private readonly faceCheck = inject(FaceCheckService);
  private readonly attentionCheck = inject(AttentionCheckService);
  private readonly windowCheck = inject(WindowCheckService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly call = inject(InterviewCallService);
  protected readonly screenRecorder = inject(ScreenRecorderService);

  readonly jobId = input.required<string>();

  private readonly selfView = viewChild<ElementRef<HTMLVideoElement>>('selfView');
  private readonly transcriptEnd = viewChild<ElementRef<HTMLElement>>('transcriptEnd');

  protected readonly draft = this.applicationService.draft;
  private readonly setup = computed(() => this.jobService.getInterviewSetup(this.jobId()));
  protected readonly byPhone = computed(() => this.jobService.interviewMode(this.jobId()) === 'phone');
  protected readonly script = computed(() => this.setup().scripts.video);
  /** HR's questions and the introduction the AI always asks first. */
  protected readonly questionCount = computed(() => this.script().questions.length + 1);
  private readonly checks = computed(() => new Set(this.setup().integrityChecks));
  protected readonly checkText = computed(() => Object.keys(CHECK_TEXTS).filter((check) => this.checks().has(check)).map((check) => CHECK_TEXTS[check]).join(', '));
  private readonly watchesAttention = computed(() => this.checks().has('looking-away') || this.checks().has('phone-visible'));
  protected readonly recorded = computed(() => this.jobService.recordsVideo(this.jobId()));
  protected readonly screenRecorded = computed(() => this.jobService.recordsScreen(this.jobId()));
  protected readonly screenReady = computed(() => !this.screenRecorded() || !!this.screenRecorder.sharing());
  protected readonly screenError = signal('');
  protected readonly phase = signal<Phase>('setup');
  protected readonly joining = signal(false);
  protected readonly ending = signal(false);
  protected readonly preview = signal<MediaStream | null>(null);
  protected readonly stream = computed(() => this.call.selfVideo() ?? this.preview());
  protected readonly deviceError = signal('');
  protected readonly problem = signal('');
  protected readonly voiceOn = signal(true);
  private readonly seconds = signal(0);
  protected readonly elapsed = computed(() => this.helper.formatTime(this.seconds()));
  protected readonly status = computed(() =>
    this.call.interviewerJoined() ? STATUS_LABELS[this.call.speaker()] : 'The interviewer is joining',
  );

  private interviewId = '';
  private joinTimer: Subscription | null = null;
  private left = false;

  constructor() {
    effect(() => {
      const video = this.selfView()?.nativeElement;
      if (video) {
        video.srcObject = this.stream();
      }
    });
    effect(() => {
      this.call.lines();
      this.transcriptEnd()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
    const clock = setInterval(() => {
      if (this.phase() === 'live' && this.call.interviewerJoined()) {
        this.seconds.update((seconds) => seconds + 1);
      }
    }, 1000);
    effect(() => {
      if (this.draft().candidateId && !this.byPhone() && this.checks().has('multiple-faces')) {
        this.faceCheck.prepare().catch((error: unknown) => console.warn('The camera check did not load', error));
      }
      if (this.draft().candidateId && !this.byPhone() && this.watchesAttention()) {
        this.attentionCheck.prepare().catch((error: unknown) => console.warn('The attention check did not load', error));
      }
    });
    const recording = new Set<MediaStreamTrack>();
    effect(() => {
      const voices = this.call.voices();
      if (this.phase() !== 'live') {
        recording.clear();
        return;
      }
      voices.filter((voice) => !recording.has(voice)).forEach((voice) => {
        recording.add(voice);
        this.recorder.addVoice(voice);
      });
    });
    const watching = computed(() => this.phase() === 'live' && this.call.interviewerJoined());
    toObservable(watching)
      .pipe(switchMap((on) => (on ? this.cheatingEvents() : EMPTY)), takeUntilDestroyed())
      .subscribe((event) => this.report(event));
    this.screenRecorder.stopped$.pipe(filter(() => this.phase() === 'live'), takeUntilDestroyed()).subscribe(() => this.report('screen-share-stopped'));
    this.call.ended$.pipe(takeUntilDestroyed()).subscribe(() => this.waitForScore());
    this.destroyRef.onDestroy(() => {
      this.left = true;
      clearInterval(clock);
      this.stopPreview();
      this.stopRecording();
      this.call.leave();
    });
  }

  protected async shareScreen(): Promise<void> {
    this.screenError.set('');
    this.screenError.set(await this.screenRecorder.share());
    if (this.left) {
      this.screenRecorder.stop();
    }
  }

  protected async testDevices(): Promise<void> {
    this.deviceError.set('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      if (this.left) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.preview.set(stream);
    } catch {
      this.deviceError.set('We could not use your camera and microphone. Allow them in your browser. The interview needs a microphone.');
    }
  }

  protected async join(): Promise<void> {
    this.joining.set(true);
    this.problem.set('');
    this.seconds.set(0);
    this.call.reset();
    this.stopPreview();
    // Checked first, because starting uses up one of the candidate's tries.
    if (!(await this.hasMicrophone())) {
      this.stopWith(NO_MICROPHONE);
      this.joining.set(false);
      return;
    }
    try {
      const access = await firstValueFrom(this.call.start(this.draft().candidateId ?? ''));
      this.interviewId = access.interviewId;
      await this.connect(access);
    } catch (error) {
      this.stopWith(errorText(error));
    }
    this.joining.set(false);
  }

  protected async finish(): Promise<void> {
    this.ending.set(true);
    this.recorder.stop();
    await this.call.finish();
    this.ending.set(false);
    this.waitForScore();
  }

  protected toggleVoice(): void {
    this.voiceOn.update((on) => !on);
    this.call.setVoice(this.voiceOn());
  }

  /** Closing the tab stops the interview, so the browser asks first. */
  protected onBeforeUnload(event: Event): void {
    if (this.phase() === 'live') {
      event.preventDefault();
    }
  }

  /** Every check HR turned on. If one breaks, the others go on. */
  private cheatingEvents(): Observable<InterviewEvent> {
    const video = () => this.selfView()?.nativeElement;
    const checks = this.checks();
    const events: Record<string, () => Observable<InterviewEvent>> = {
      'tab-switch': () => this.windowCheck.leaves(),
      'second-screen': () => this.windowCheck.secondScreen(),
      'copy-paste': () => this.windowCheck.copies(),
      'multiple-faces': () => merge(this.windowCheck.camera(() => this.stream()), this.faceCheck.watch(video)),
    };
    const running = Object.keys(events).filter((check) => checks.has(check)).map((check) => events[check]());
    if (this.watchesAttention()) {
      running.push(this.attentionCheck.watch(video, { gaze: checks.has('looking-away'), phone: checks.has('phone-visible') }));
    }
    return merge(...running.map((check) => check.pipe(catchError((error: unknown) => {
      console.warn('A cheating check stopped', error);
      return EMPTY;
    }))));
  }

  private report(event: InterviewEvent): void {
    const at = Math.max(0, this.seconds() - (SECONDS_TO_NOTICE[event] ?? 0));
    this.call.reportEvent(this.interviewId, event, at).subscribe({ error: () => undefined });
  }

  private async hasMicrophone(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch {
      return false;
    }
  }

  private async connect(access: Parameters<InterviewCallService['join']>[0]): Promise<void> {
    try {
      await this.call.join(access, this.checks().has('second-voice'));
    } catch {
      this.stopWith(NO_CONNECTION);
      return;
    }
    if (this.left) {
      this.call.leave();
      return;
    }
    if (this.recorded()) {
      this.recorder.start(access.interviewId, this.call.selfVideo());
    }
    this.screenRecorder.start(access.interviewId);
    this.phase.set('live');
    this.joinTimer = timer(JOIN_LIMIT_MS).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (!this.call.interviewerJoined()) {
        this.stopWith(NO_INTERVIEWER);
      }
    });
  }

  private waitForScore(): void {
    if (this.phase() !== 'live') {
      return;
    }
    this.joinTimer?.unsubscribe();
    this.phase.set('scoring');
    this.stopRecording();
    let last: InterviewStatus = 'live';
    timer(0, CHECK_EVERY_MS)
      .pipe(
        switchMap(() => this.call.status(this.interviewId).pipe(retry({ count: 3, delay: CHECK_EVERY_MS }))),
        takeWhile((status) => !FINAL.has(status), true),
        takeUntilDestroyed(this.destroyRef),
        takeWhile((_, index) => index * CHECK_EVERY_MS < SCORING_LIMIT_SECONDS * 1000),
      )
      .subscribe({
        next: (status) => (last = status),
        error: (error: unknown) => this.stopWith(errorText(error)),
        complete: () => this.onScored(last),
      });
  }

  private onScored(status: InterviewStatus): void {
    if (this.left) {
      return;
    }
    if (status !== 'completed') {
      this.stopWith(FINAL.has(status) ? NOT_SCORED : SLOW_SCORING);
      return;
    }
    this.candidateService
      .loadOne(this.draft().candidateId)
      .subscribe(() => void this.router.navigate(['/apply', this.jobId(), this.flow.nextPage()]));
  }

  private stopWith(problem: string): void {
    this.joinTimer?.unsubscribe();
    this.stopRecording();
    this.call.leave();
    this.problem.set(problem);
    this.phase.set('problem');
  }

  private stopRecording(): void {
    this.recorder.stop();
    this.screenRecorder.stop();
  }

  private stopPreview(): void {
    this.preview()?.getTracks().forEach((track) => track.stop());
    this.preview.set(null);
  }
}
