import { Injectable } from '@angular/core';
import { Observable, distinctUntilChanged, filter, fromEvent, map, merge, of, switchMap, throttleTime, timer } from 'rxjs';
import { InterviewEvent } from '../models/interview-event.model';

/** Chrome and Edge know this. Other browsers leave it undefined. */
type ScreenInfo = Screen & { isExtended?: boolean };

/** A click on the browser's own buttons takes the focus for a moment, so a short loss does not count. */
const FOCUS_LOST_MS = 1000;
const SCREEN_EVERY_MS = 3000;
const CAMERA_EVERY_MS = 1000;
/** A camera often drops out for a moment when it starts. */
const CAMERA_OFF_CHECKS = 3;
const COPY_PAUSE_MS = 5000;
/** Programs that can play a prepared video as a camera. Apps that use a phone as a webcam are fine. */
const VIRTUAL_CAMERA = /\bobs\b|virtual|manycam|xsplit|snap camera|fake/i;

/** Notices what happens around the page: other windows, other screens, copied text and the camera itself. */
@Injectable({ providedIn: 'root' })
export class WindowCheckService {
  /** Emits once each time the person goes to another tab, window or app. */
  leaves(): Observable<InterviewEvent> {
    return merge(fromEvent(document, 'visibilitychange'), fromEvent(window, 'blur'), fromEvent(window, 'focus')).pipe(
      switchMap(() => {
        if (document.hidden) {
          return of(true);
        }
        return document.hasFocus() ? of(false) : timer(FOCUS_LOST_MS).pipe(map(() => !document.hasFocus()));
      }),
      distinctUntilChanged(),
      filter(Boolean),
      map((): InterviewEvent => 'left-window'),
    );
  }

  /** Emits nothing in browsers that cannot tell, so HR sees that this was not checked. */
  secondScreen(): Observable<InterviewEvent> {
    const info: ScreenInfo = window.screen;
    if (info.isExtended === undefined) {
      return of();
    }
    const connected = timer(0, SCREEN_EVERY_MS).pipe(
      map(() => !!info.isExtended),
      distinctUntilChanged(),
      filter(Boolean),
      map((): InterviewEvent => 'second-screen'),
    );
    return merge(of<InterviewEvent>('screen-check-on'), connected);
  }

  copies(): Observable<InterviewEvent> {
    return merge(fromEvent(document, 'copy'), fromEvent(document, 'cut')).pipe(
      throttleTime(COPY_PAUSE_MS),
      map((): InterviewEvent => 'copied-text'),
    );
  }

  camera(stream: () => MediaStream | null): Observable<InterviewEvent> {
    const checks = timer(CAMERA_EVERY_MS, CAMERA_EVERY_MS).pipe(map(() => stream()?.getVideoTracks()[0]));
    let offFor = 0;
    const off = checks.pipe(
      map((track) => (offFor = this.works(track) ? 0 : offFor + 1) >= CAMERA_OFF_CHECKS),
      distinctUntilChanged(),
      filter(Boolean),
      map((): InterviewEvent => 'camera-off'),
    );
    const virtual = checks.pipe(
      map((track) => VIRTUAL_CAMERA.test(track?.label ?? '')),
      distinctUntilChanged(),
      filter(Boolean),
      map((): InterviewEvent => 'virtual-camera'),
    );
    return merge(off, virtual);
  }

  works(track: MediaStreamTrack | undefined): boolean {
    return !!track && track.readyState === 'live' && track.enabled && !track.muted;
  }
}
