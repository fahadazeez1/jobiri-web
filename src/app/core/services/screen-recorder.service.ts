import { Injectable, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { RecordingUploadService } from './recording-upload.service';

/** Chrome and Edge know these. Other browsers ignore them. */
type ScreenOptions = DisplayMediaStreamOptions & { monitorTypeSurfaces?: 'include'; surfaceSwitching?: 'exclude'; selfBrowserSurface?: 'exclude' };

/** A screen changes slowly, so a few pictures a second keep the text sharp and the file small. */
const QUALITY = { videoBitsPerSecond: 500_000 };
const SCREEN: ScreenOptions = {
  video: { displaySurface: 'monitor', frameRate: { max: 5 }, width: { max: 1920 }, height: { max: 1080 } },
  audio: false, monitorTypeSurfaces: 'include', surfaceSwitching: 'exclude', selfBrowserSurface: 'exclude',
};

const NOT_SUPPORTED = 'This browser cannot share your screen. Open this page in Chrome or Edge on a computer.';
const NOT_SHARED = 'Your screen is not shared yet. Click the button and allow it.';
const WHOLE_SCREEN = 'Please choose "Entire screen", not a window or a tab.';

/** Asks the candidate to share their whole screen, and records it. It has no sound, because the camera recording has both voices. */
@Injectable({ providedIn: 'root' })
export class ScreenRecorderService {
  private readonly upload = inject(RecordingUploadService);
  private readonly stream = signal<MediaStream | null>(null);
  private readonly stops = new Subject<void>();
  private recorder: MediaRecorder | null = null;

  readonly sharing = this.stream.asReadonly();
  /** The candidate stopped sharing. It does not emit when the interview ends. */
  readonly stopped$ = this.stops.asObservable();

  /** Must run right after a click, or the browser refuses. Returns what went wrong, or an empty text. */
  async share(): Promise<string> {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      return NOT_SUPPORTED;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia(SCREEN);
    } catch {
      return NOT_SHARED;
    }
    const [track] = stream.getVideoTracks();
    const { displaySurface } = track.getSettings();
    // Some browsers do not say what was chosen.
    if (displaySurface && displaySurface !== 'monitor') {
      track.stop();
      return WHOLE_SCREEN;
    }
    this.stop();
    track.addEventListener('ended', () => {
      this.stop();
      this.stops.next();
    }, { once: true });
    this.stream.set(stream);
    return '';
  }

  start(interviewId: string): void {
    const stream = this.stream();
    if (stream) {
      this.recorder = this.upload.record(interviewId, 'SCREEN', stream, QUALITY);
    }
  }

  stop(): void {
    this.upload.stop(this.recorder);
    this.recorder = null;
    this.stream()?.getTracks().forEach((track) => track.stop());
    this.stream.set(null);
  }
}
