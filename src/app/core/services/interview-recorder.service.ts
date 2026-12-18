import { Injectable, inject } from '@angular/core';
import { RecordingUploadService } from './recording-upload.service';

/** Clear enough to see a face, and small enough to send during the call. */
const QUALITY = { videoBitsPerSecond: 400_000, audioBitsPerSecond: 48_000 };

/** Records the candidate's camera with both voices. */
@Injectable({ providedIn: 'root' })
export class InterviewRecorderService {
  private readonly upload = inject(RecordingUploadService);
  private recorder: MediaRecorder | null = null;
  private audio: AudioContext | null = null;
  private mix: MediaStreamAudioDestinationNode | null = null;

  start(interviewId: string, camera: MediaStream | null): void {
    this.audio = new AudioContext();
    void this.audio.resume();
    this.mix = this.audio.createMediaStreamDestination();
    const stream = new MediaStream([...(camera?.getVideoTracks() ?? []), ...this.mix.stream.getAudioTracks()]);
    this.recorder = this.upload.record(interviewId, 'CAMERA', stream, QUALITY);
  }

  /** Adds a voice to the recording. People can join after it started. */
  addVoice(track: MediaStreamTrack): void {
    if (this.audio && this.mix) {
      this.audio.createMediaStreamSource(new MediaStream([track])).connect(this.mix);
    }
  }

  stop(): void {
    this.upload.stop(this.recorder);
    void this.audio?.close();
    this.recorder = null;
    this.audio = null;
    this.mix = null;
  }
}
