import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { RemoteParticipant, RemoteTrack, Room, RoomEvent, Track } from 'livekit-client';
import { Observable, Subject, map } from 'rxjs';
import { InterviewAccess, InterviewStatus } from '../models/interview-access.model';
import { InterviewEvent } from '../models/interview-event.model';
import { TranscriptLine } from '../models/transcript-line.model';
import { SILENT } from './api-error.interceptor';

export type Speaker = 'ai' | 'candidate' | 'none';

/** These names must match jobiri-agent/src/main.ts. */
const TRANSCRIPTION_TOPIC = 'lk.transcription';
const AGENT_STATE = 'lk.agent.state';
const QUESTION = 'jobiri.question';
const ANSWER_SECONDS = 'jobiri.answerSeconds';
const ENDED = 'jobiri.ended';
const END_METHOD = 'end-interview';

const SPEAKERS: Record<string, Speaker> = { speaking: 'ai', listening: 'candidate' };

/** One LiveKit call with the AI interviewer. Provide it in the page, so leaving the page ends the call. */
@Injectable()
export class InterviewCallService {
  private readonly http = inject(HttpClient);
  private room: Room | null = null;
  private readonly sounds: HTMLMediaElement[] = [];
  private readonly segments = signal<ReadonlyMap<string, TranscriptLine>>(new Map());
  private readonly endedEvents = new Subject<void>();

  readonly lines = signal<TranscriptLine[]>([]);
  readonly speaker = signal<Speaker>('none');
  readonly questionNumber = signal(0);
  readonly answerLimit = signal<number | null>(null);
  readonly interviewerJoined = signal(false);
  readonly selfVideo = signal<MediaStream | null>(null);
  /** The candidate's microphone and the AI, for the recording. */
  readonly voices = signal<MediaStreamTrack[]>([]);
  /** The interviewer finished, or the connection was lost for good. */
  readonly ended$ = this.endedEvents.asObservable();

  start(candidateId: string): Observable<InterviewAccess> {
    return this.http.post<InterviewAccess>('/api/interviews', { candidateId }, { context: this.silent() });
  }

  status(interviewId: string): Observable<InterviewStatus> {
    return this.http
      .get<{ status: InterviewStatus }>(`/api/interviews/${interviewId}/status`, { context: this.silent() })
      .pipe(map(({ status }) => status));
  }

  reportEvent(interviewId: string, type: InterviewEvent, at: number): Observable<void> {
    return this.http.post<void>(`/api/interviews/${interviewId}/events`, { type, at }, { context: this.silent() });
  }

  /** Voice isolation removes other people's voices, so it is off when HR wants to know about a second voice. */
  async join({ url, token }: InterviewAccess, hearEveryone: boolean): Promise<void> {
    const room = new Room({ adaptiveStream: true, dynacast: true, audioCaptureDefaults: { voiceIsolation: !hearEveryone } });
    this.room = room;
    this.listen(room);
    await room.connect(url, token);
    room.remoteParticipants.forEach((participant) => this.onInterviewer(participant));
    const microphone = await room.localParticipant.setMicrophoneEnabled(true);
    if (microphone?.track) {
      this.addVoice(microphone.track.mediaStreamTrack);
    }
    await this.turnOnCamera(room);
  }

  setVoice(on: boolean): void {
    this.sounds.forEach((sound) => (sound.muted = !on));
  }

  /** Tells the interviewer that the candidate chose to finish, so the answers so far are scored. */
  async finish(): Promise<void> {
    const interviewer = [...(this.room?.remoteParticipants.values() ?? [])].find((participant) => participant.isAgent);
    if (interviewer) {
      await this.room?.localParticipant
        .performRpc({ destinationIdentity: interviewer.identity, method: END_METHOD, payload: '' })
        .catch(() => undefined);
    }
    this.leave();
  }

  leave(): void {
    const room = this.room;
    this.room = null;
    void room?.disconnect();
    this.sounds.splice(0).forEach((sound) => sound.remove());
    this.selfVideo.set(null);
    this.voices.set([]);
  }

  reset(): void {
    this.leave();
    this.segments.set(new Map());
    this.lines.set([]);
    this.speaker.set('none');
    this.questionNumber.set(0);
    this.answerLimit.set(null);
    this.interviewerJoined.set(false);
  }

  private listen(room: Room): void {
    room
      .on(RoomEvent.ParticipantConnected, (participant) => this.onInterviewer(participant))
      .on(RoomEvent.ParticipantAttributesChanged, (_, participant) => {
        if (participant instanceof RemoteParticipant) {
          this.onInterviewer(participant);
        }
      })
      .on(RoomEvent.TrackSubscribed, (track) => this.play(track))
      .on(RoomEvent.Disconnected, () => this.onEnded(room))
      .on(RoomEvent.ParticipantDisconnected, (participant) => {
        if (participant.isAgent) {
          this.onEnded(room);
        }
      });
    room.registerTextStreamHandler(TRANSCRIPTION_TOPIC, async (reader, { identity }) => {
      const id = reader.info.attributes?.['lk.segment_id'] ?? reader.info.id;
      const speaker = identity === room.localParticipant.identity ? 'candidate' : 'ai';
      let text = '';
      try {
        for await (const chunk of reader) {
          text += chunk;
          this.write(id, { speaker, text });
        }
      } catch {
        // The stream was cut off. What arrived so far stays on the screen.
      }
    });
  }

  /** Newer text for the same segment replaces the older, less certain text. */
  private write(id: string, line: TranscriptLine): void {
    this.segments.update((segments) => new Map(segments).set(id, line));
    this.lines.set([...this.segments().values()].filter(({ text }) => text.trim()));
  }

  private onInterviewer(participant: RemoteParticipant): void {
    if (!participant.isAgent) {
      return;
    }
    const { attributes } = participant;
    this.interviewerJoined.set(true);
    this.speaker.set(SPEAKERS[attributes[AGENT_STATE]] ?? 'none');
    this.questionNumber.set(Number(attributes[QUESTION] ?? 0));
    this.answerLimit.set(Number(attributes[ANSWER_SECONDS]) || null);
    if (attributes[ENDED] && this.room) {
      this.onEnded(this.room);
    }
  }

  private onEnded(room: Room): void {
    if (this.room === room) {
      this.leave();
      this.endedEvents.next();
    }
  }

  private play(track: RemoteTrack): void {
    if (track.kind === Track.Kind.Audio) {
      const sound = track.attach();
      this.sounds.push(sound);
      document.body.append(sound);
      this.addVoice(track.mediaStreamTrack);
    }
  }

  private addVoice(track: MediaStreamTrack): void {
    this.voices.update((voices) => [...voices, track]);
  }

  /** The interview also works without a camera. */
  private async turnOnCamera(room: Room): Promise<void> {
    try {
      const publication = await room.localParticipant.setCameraEnabled(true);
      const track = publication?.track?.mediaStreamTrack;
      this.selfVideo.set(track ? new MediaStream([track]) : null);
    } catch {
      this.selfVideo.set(null);
    }
  }

  private silent(): HttpContext {
    return new HttpContext().set(SILENT, true);
  }
}
