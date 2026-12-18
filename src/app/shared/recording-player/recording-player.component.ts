import { Component, ElementRef, computed, input, linkedSignal, viewChild } from '@angular/core';

/** Far past the end. Chrome then finds the real length, which its recordings do not contain. */
const PAST_END_SECONDS = 1e7;

const LEAD_SECONDS = 2;

/** Plays the recording of one interview. */
@Component({
  selector: 'app-recording-player',
  template: `
    @if (missing()) {
      <p class="muted" role="status">The recording file was not found.</p>
    } @else {
      <video #video controls preload="metadata" playsinline aria-label="Interview recording" [src]="url()" (loadedmetadata)="findLength($event)" (error)="missing.set(true)"></video>
    }
  `,
  styles: `
    video { display: block; width: 100%; margin: 14px 0 6px; border-radius: 2px; background: #000; aspect-ratio: 16 / 9; }
    p { margin: 14px 0; }
  `,
})
export class RecordingPlayer {
  readonly recordingId = input.required<string>();

  protected readonly url = computed(() => `/api/interviews/${this.recordingId()}/recording`);
  protected readonly missing = linkedSignal(() => !this.recordingId());

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');

  /** Starts a little earlier, so HR sees how it began. */
  playFrom(seconds: number): void {
    const video = this.video()?.nativeElement;
    if (video) {
      video.currentTime = Math.max(0, seconds - LEAD_SECONDS);
      video.scrollIntoView({ block: 'nearest' });
      video.play().catch(() => undefined);
    }
  }

  protected findLength({ target }: Event): void {
    if (target instanceof HTMLVideoElement && target.duration === Infinity) {
      target.addEventListener('seeked', () => (target.currentTime = 0), { once: true });
      target.currentTime = PAST_END_SECONDS;
    }
  }
}
