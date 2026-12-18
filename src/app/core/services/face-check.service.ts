import { Injectable, inject } from '@angular/core';
import type { FaceDetection } from '@mediapipe/face_detection';
import { Observable, connect, distinctUntilChanged, exhaustMap, filter, map, merge, scan, take, timer } from 'rxjs';
import { InterviewEvent } from '../models/interview-event.model';
import { WindowCheckService } from './window-check.service';

type FaceState = 'one-face' | 'no-face' | 'many-faces';

interface Watched {
  state: FaceState;
  recent: number[];
}

export interface FaceBox {
  x: number;
  y: number;
  size: number;
}

declare global {
  interface Window {
    FaceDetection?: typeof FaceDetection;
  }
}

const FOLDER = '/face/';
const CHECK_EVERY_MS = 1500;
const MIN_CONFIDENCE = 0.5;
/** A quick look away or one blurred picture is normal, so the last few checks decide together. */
const CHECKS_REMEMBERED = 4;
/** Someone behind the candidate turns their head, so their face is not found every time. */
const MANY_FACES_NEEDED = 2;
/** The detector misses small faces in a wide picture, so it also looks at square parts of it. */
const PARTS = 3;
const PART_PIXELS = 512;

/** How long something has been going on when it is reported. */
export const SECONDS_TO_NOTICE: Partial<Record<InterviewEvent, number>> = {
  'many-faces': 2, 'no-face': 6, 'looking-away': 4, 'phone-visible': 3, 'camera-off': 3, 'left-window': 1,
};

/** Neighbouring parts overlap, so the same face can be found twice. */
export function differentFaces(faces: FaceBox[]): FaceBox[] {
  return [...faces]
    .sort((first, second) => second.size - first.size)
    .reduce((kept: FaceBox[], face) => {
      const known = kept.some(({ x, y, size }) => Math.abs(x - face.x) < size * 0.6 && Math.abs(y - face.y) < size * 0.6);
      return known ? kept : [...kept, face];
    }, []);
}

/** Counts faces inside the browser. No picture is saved or sent anywhere. Only the event is reported. */
@Injectable({ providedIn: 'root' })
export class FaceCheckService {
  private readonly windowCheck = inject(WindowCheckService);
  private detector: Promise<FaceDetection> | null = null;
  private faces: FaceBox[] = [];
  private readonly part = document.createElement('canvas');

  /** Loads the detector early, because the first load takes a few seconds. */
  async prepare(): Promise<void> {
    this.detector ??= this.load();
    await this.detector;
  }

  /** First says that the check works. Then emits once each time the face goes missing or a second one appears. A switched-off camera has its own flag, so it is skipped here. */
  watch(video: () => HTMLVideoElement | undefined): Observable<InterviewEvent> {
    return timer(CHECK_EVERY_MS, CHECK_EVERY_MS).pipe(
      filter(() => !document.hidden && !!video()?.videoWidth && this.windowCheck.works(this.track(video()))),
      exhaustMap(() => this.count(video())),
      connect((counts) => merge(counts.pipe(take(1), map((): InterviewEvent => 'face-check-on')), this.events(counts))),
    );
  }

  events(faceCounts: Observable<number>): Observable<InterviewEvent> {
    return faceCounts.pipe(
      scan((watched: Watched, faces): Watched => {
        const recent = [...watched.recent, faces].slice(-CHECKS_REMEMBERED);
        return { state: this.stateOf(recent) ?? watched.state, recent };
      }, { state: 'one-face', recent: [] }),
      map(({ state }) => state),
      distinctUntilChanged(),
      filter((state) => state !== 'one-face'),
    );
  }

  async count(video: HTMLVideoElement | undefined): Promise<number> {
    this.detector ??= this.load();
    const detector = await this.detector;
    if (!video?.srcObject || !video.videoWidth) {
      return 0;
    }
    const { videoWidth: width, videoHeight: height } = video;
    const side = Math.min(width, height);
    const found: FaceBox[] = [];
    for (let index = 0; index < PARTS; index++) {
      const left = ((width - side) * index) / (PARTS - 1);
      const top = ((height - side) * index) / (PARTS - 1);
      this.part.width = this.part.height = PART_PIXELS;
      this.part.getContext('2d')?.drawImage(video, left, top, side, side, 0, 0, PART_PIXELS, PART_PIXELS);
      await detector.send({ image: this.part });
      found.push(...this.faces.map(({ x, y, size }) => ({ x: left + x * side, y: top + y * side, size: size * side })));
    }
    return differentFaces(found).length;
  }

  private track(video: HTMLVideoElement | undefined): MediaStreamTrack | undefined {
    return video?.srcObject instanceof MediaStream ? video.srcObject.getVideoTracks()[0] : undefined;
  }

  /** Null when the last checks do not agree yet. */
  private stateOf(recent: number[]): FaceState | null {
    const many = recent.filter((faces) => faces > 1).length;
    if (many >= MANY_FACES_NEEDED) {
      return 'many-faces';
    }
    if (recent.length === CHECKS_REMEMBERED && recent.every((faces) => !faces)) {
      return 'no-face';
    }
    return !many && recent.slice(-2).every((faces) => faces === 1) ? 'one-face' : null;
  }

  private async load(): Promise<FaceDetection> {
    await this.addScript();
    if (!window.FaceDetection) {
      throw new Error('The face detector did not load');
    }
    const detector = new window.FaceDetection({ locateFile: (file) => FOLDER + file });
    detector.setOptions({ model: 'short', minDetectionConfidence: MIN_CONFIDENCE });
    detector.onResults(({ detections }) => {
      this.faces = detections.map(({ boundingBox }) => ({ x: boundingBox.xCenter, y: boundingBox.yCenter, size: boundingBox.width }));
    });
    await detector.initialize();
    return detector;
  }

  /** The package is an old-style script, so it cannot be imported. */
  private addScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${FOLDER}face_detection.js`;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('The face detector did not load'));
      document.head.append(script);
    });
  }
}
