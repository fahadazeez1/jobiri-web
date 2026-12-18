import { Injectable } from '@angular/core';
import type { FaceLandmarker, ObjectDetector } from '@mediapipe/tasks-vision';
import { Observable, defer, distinctUntilChanged, filter, map, merge, of, scan, switchMap, timer } from 'rxjs';
import { InterviewEvent } from '../models/interview-event.model';
import { Gaze, GazeWatch, toGaze } from './gaze-watch';

interface Detectors {
  face: FaceLandmarker;
  objects: ObjectDetector;
}

/** What HR turned on. */
export interface AttentionChecks {
  gaze: boolean;
  phone: boolean;
}

const FOLDER = '/vision';
const GAZE_EVERY_MS = 500;
const PHONE_EVERY_MS = 750;
const PHONE = 'cell phone';
/** In test recordings other things scored up to 0.46, and phones from 0.6. */
const PHONE_CONFIDENCE = 0.5;
/** A phone is too small in a wide picture, so each check looks at one square half of it, in turn. */
const PARTS = 2;
const PART_PIXELS = 512;
/** One picture can be wrong, so a phone must be seen in 2 of the last 6. */
const PHONE_CHECKS = 6;
const PHONE_CHECKS_NEEDED = 2;

/** Notices looking away and phones inside the browser. No picture is saved or sent anywhere. Only the event is reported. */
@Injectable({ providedIn: 'root' })
export class AttentionCheckService {
  private detectors: Promise<Detectors> | null = null;
  private readonly part = document.createElement('canvas');

  /** Loads the models early, because the first load takes a few seconds. */
  async prepare(): Promise<void> {
    await this.load();
  }

  /** First says that the checks work. Then emits each time something is noticed. */
  watch(video: () => HTMLVideoElement | undefined, checks: AttentionChecks): Observable<InterviewEvent> {
    return defer(() => this.load()).pipe(
      switchMap((detectors) =>
        merge(
          of<InterviewEvent>('attention-check-on'),
          checks.gaze ? this.gazeEvents(this.every(GAZE_EVERY_MS, video).pipe(map((picture) => this.gaze(detectors.face, picture)))) : of(),
          checks.phone ? this.phoneEvents(this.every(PHONE_EVERY_MS, video).pipe(map((picture, index) => this.seesPhone(detectors.objects, picture, index % PARTS)))) : of(),
        ),
      ),
    );
  }

  gazeEvents(gazes: Observable<Gaze | null>): Observable<InterviewEvent> {
    return defer(() => {
      const watch = new GazeWatch();
      return gazes.pipe(map((gaze) => watch.next(gaze)), filter((event) => event !== null));
    });
  }

  phoneEvents(seen: Observable<boolean>): Observable<InterviewEvent> {
    return seen.pipe(
      scan(({ visible, recent }, now) => {
        const last = [...recent, now].slice(-PHONE_CHECKS);
        const times = last.filter(Boolean).length;
        return { visible: times >= PHONE_CHECKS_NEEDED || (visible && times > 0), recent: last };
      }, { visible: false, recent: [] as boolean[] }),
      map(({ visible }) => visible),
      distinctUntilChanged(),
      filter(Boolean),
      map((): InterviewEvent => 'phone-visible'),
    );
  }

  gaze(detector: FaceLandmarker, video: HTMLVideoElement): Gaze | null {
    const { facialTransformationMatrixes: [matrix], faceBlendshapes: [shapes] } = detector.detectForVideo(video, performance.now());
    return matrix && shapes ? toGaze(matrix.data, new Map(shapes.categories.map(({ categoryName, score }) => [categoryName, score]))) : null;
  }

  seesPhone(detector: ObjectDetector, video: HTMLVideoElement, part: number): boolean {
    const { videoWidth, videoHeight } = video;
    const side = Math.min(videoWidth, videoHeight);
    this.part.width = this.part.height = PART_PIXELS;
    this.part.getContext('2d')?.drawImage(video, (videoWidth - side) * part, (videoHeight - side) * part, side, side, 0, 0, PART_PIXELS, PART_PIXELS);
    return detector.detectForVideo(this.part, performance.now()).detections.length > 0;
  }

  load(): Promise<Detectors> {
    this.detectors ??= this.create().catch((error: unknown) => {
      this.detectors = null;
      throw error;
    });
    return this.detectors;
  }

  private every(milliseconds: number, video: () => HTMLVideoElement | undefined): Observable<HTMLVideoElement> {
    return timer(milliseconds, milliseconds).pipe(
      map(video),
      filter((picture): picture is HTMLVideoElement => !document.hidden && !!picture?.srcObject && !!picture.videoWidth),
    );
  }

  private async create(): Promise<Detectors> {
    const { FaceLandmarker, FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision');
    const files = await FilesetResolver.forVisionTasks(FOLDER);
    const [face, objects] = await Promise.all([
      FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: `${FOLDER}/face_landmarker.task` },
        runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
      }),
      ObjectDetector.createFromOptions(files, {
        baseOptions: { modelAssetPath: `${FOLDER}/efficientdet_lite0.tflite` },
        runningMode: 'VIDEO', categoryAllowlist: [PHONE], scoreThreshold: PHONE_CONFIDENCE,
      }),
    ]);
    return { face, objects };
  }
}
