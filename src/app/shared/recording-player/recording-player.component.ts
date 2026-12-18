import { Component, ElementRef, computed, input, linkedSignal, viewChild } from '@angular/core';

/** Far past the end. Chrome then finds the real length, which its recordings do not contain. */
const PAST_END_SECONDS = 1e7;

const LEAD_SECONDS = 2;
/** The two videos may drift apart by this much before the screen jumps. */
const MAX_DRIFT_SECONDS = 0.5;

/** Plays the recording of one interview. The screen follows the camera video, so HR sees both at the same moment. */
@Component({
  selector: 'app-recording-player',
  template: `
    @if (recordingId()) {
      @if (cameraMissing()) {
        <p class="muted" role="status">The recording file was not found.</p>
      } @else {
        <video #camera controls preload="metadata" playsinline aria-label="Interview recording" [src]="cameraUrl()" (loadedmetadata)="findLength($event)" (error)="cameraMissing.set(true)"
          (play)="follow()" (pause)="follow()" (seeked)="follow()" (timeupdate)="follow()" (ratechange)="follow()"></video>
      }
    }
    @if (screenId()) {
      <h3>Their screen</h3>
      @if (screenMissing()) {
        <p class="muted" role="status">The screen recording was not found.</p>
      } @else {
        <video #screen controls muted preload="metadata" playsinline aria-label="Screen recording" [src]="screenUrl()" (loadedmetadata)="findLength($event)" (error)="screenMissing.set(true)"></video>
      }
    }
  `,
  styles: `
    video { display: block; width: 100%; margin: 14px 0 6px; border-radius: 2px; background: #000; aspect-ratio: 16 / 9; }
    h3 { margin: 18px 0 0; font-size: 14px; }
    p { margin: 14px 0; }
  `,
})
export class RecordingPlayer {
  readonly recordingId = input<string | null>(null);
  readonly screenId = input<string | null>(null);

  protected readonly cameraUrl = computed(() => `/api/interviews/${this.recordingId()}/recording`);
  protected readonly screenUrl = computed(() => `/api/interviews/${this.screenId()}/recording?kind=SCREEN`);
  protected readonly cameraMissing = linkedSignal(() => !this.recordingId());
  protected readonly screenMissing = linkedSignal(() => !this.screenId());

  private readonly camera = viewChild<ElementRef<HTMLVideoElement>>('camera');
  private readonly screen = viewChild<ElementRef<HTMLVideoElement>>('screen');

  /** Starts a little earlier, so HR sees how it began. */
  playFrom(seconds: number): void {
    const video = (this.camera() ?? this.screen())?.nativeElement;
    if (video) {
      video.currentTime = Math.max(0, seconds - LEAD_SECONDS);
      video.scrollIntoView({ block: 'nearest' });
      video.play().catch(() => undefined);
    }
  }

  protected follow(): void {
    const camera = this.camera()?.nativeElement;
    const screen = this.screen()?.nativeElement;
    // Until the real length is known, the camera video jumps to its end and back.
    if (!camera || !screen || camera.duration === Infinity || screen.duration === Infinity || !screen.duration) {
      return;
    }
    screen.playbackRate = camera.playbackRate;
    // Sharing may have stopped before the interview ended.
    const time = Math.min(camera.currentTime, screen.duration);
    if (Math.abs(screen.currentTime - time) > MAX_DRIFT_SECONDS) {
      screen.currentTime = time;
    }
    const playing = !camera.paused && camera.currentTime < screen.duration;
    if (playing && screen.paused) {
      screen.play().catch(() => undefined);
    } else if (!playing && !screen.paused) {
      screen.pause();
    }
  }

  protected findLength({ target }: Event): void {
    if (target instanceof HTMLVideoElement && target.duration === Infinity) {
      target.addEventListener('seeked', () => (target.currentTime = 0), { once: true });
      target.currentTime = PAST_END_SECONDS;
    }
  }
}
