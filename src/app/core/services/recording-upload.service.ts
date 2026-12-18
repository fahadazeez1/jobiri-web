import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Subject, catchError, concatMap, retry } from 'rxjs';
import { SILENT } from './api-error.interceptor';

/** The names must match RecordingKind in jobiri-backend. */
export type RecordingKind = 'CAMERA' | 'SCREEN';

const PART_MS = 4000;
const TYPES = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
const RETRY = { count: 5, delay: 2000 };

/** Records a stream and sends it to the backend in small parts during the interview. */
@Injectable({ providedIn: 'root' })
export class RecordingUploadService {
  private readonly http = inject(HttpClient);

  /** Null when this browser cannot record. The interview goes on without it. */
  record(interviewId: string, kind: RecordingKind, stream: MediaStream, quality: MediaRecorderOptions): MediaRecorder | null {
    const mimeType = typeof MediaRecorder === 'undefined' ? undefined : TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      console.warn('This browser cannot record');
      return null;
    }
    const recorder = new MediaRecorder(stream, { mimeType, ...quality });
    const parts = new Subject<Blob>();
    const options = { params: new HttpParams().set('kind', kind), context: new HttpContext().set(SILENT, true) };
    // One at a time and in order, because the backend adds each part to the end of the file.
    parts
      .pipe(
        concatMap((data, part) => this.http.post<void>(`/api/interviews/${interviewId}/recording/${part}`, data, options).pipe(retry(RETRY))),
        catchError((error: unknown) => {
          console.warn('A part of the recording was not saved', error);
          this.stop(recorder);
          return EMPTY;
        }),
      )
      .subscribe();
    // Spring cannot read the codec list after the type.
    const [type] = mimeType.split(';');
    recorder.ondataavailable = ({ data }) => {
      if (data.size) {
        parts.next(new Blob([data], { type }));
      }
    };
    recorder.onstop = () => parts.complete();
    recorder.start(PART_MS);
    return recorder;
  }

  stop(recorder: MediaRecorder | null): void {
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }
}
