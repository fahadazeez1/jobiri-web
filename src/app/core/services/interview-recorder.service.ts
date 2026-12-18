import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Subject, catchError, concatMap, retry } from 'rxjs';
import { SILENT } from './api-error.interceptor';

interface Part {
  url: string;
  data: Blob;
}

const PART_MS = 4000;
const TYPES = ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
/** Clear enough to see a face, and small enough to send during the call. */
const QUALITY = { videoBitsPerSecond: 400_000, audioBitsPerSecond: 48_000 };
const RETRY = { count: 5, delay: 2000 };

/** Records the candidate's camera with both voices, and sends it to the backend in small parts during the interview. */
@Injectable({ providedIn: 'root' })
export class InterviewRecorderService {
  private readonly http = inject(HttpClient);
  private readonly parts = new Subject<Part>();
  private recorder: MediaRecorder | null = null;
  private audio: AudioContext | null = null;
  private mix: MediaStreamAudioDestinationNode | null = null;

  constructor() {
    // One at a time and in order, because the backend adds each part to the end of the file.
    this.parts
      .pipe(
        concatMap(({ url, data }) =>
          this.http.post<void>(url, data, { context: new HttpContext().set(SILENT, true) }).pipe(
            retry(RETRY),
            catchError((error: unknown) => {
              console.warn('A part of the recording was not saved', error);
              this.stop();
              return EMPTY;
            }),
          ),
        ),
      )
      .subscribe();
  }

  /** The interview goes on without a recording when the browser cannot record. */
  start(interviewId: string, camera: MediaStream | null): void {
    const mimeType = typeof MediaRecorder === 'undefined' ? undefined : TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      console.warn('This browser cannot record');
      return;
    }
    this.audio = new AudioContext();
    void this.audio.resume();
    this.mix = this.audio.createMediaStreamDestination();
    const stream = new MediaStream([...(camera?.getVideoTracks() ?? []), ...this.mix.stream.getAudioTracks()]);
    const recorder = new MediaRecorder(stream, { mimeType, ...QUALITY });
    // Spring cannot read the codec list after the type.
    const [type] = mimeType.split(';');
    let part = 0;
    recorder.ondataavailable = ({ data }) => {
      if (data.size) {
        this.parts.next({ url: `/api/interviews/${interviewId}/recording/${part++}`, data: new Blob([data], { type }) });
      }
    };
    recorder.start(PART_MS);
    this.recorder = recorder;
  }

  /** Adds a voice to the recording. People can join after it started. */
  addVoice(track: MediaStreamTrack): void {
    if (this.audio && this.mix) {
      this.audio.createMediaStreamSource(new MediaStream([track])).connect(this.mix);
    }
  }

  stop(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
    }
    void this.audio?.close();
    this.recorder = null;
    this.audio = null;
    this.mix = null;
  }
}
