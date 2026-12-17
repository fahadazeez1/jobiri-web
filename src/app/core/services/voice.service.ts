import { Injectable } from '@angular/core';
import { InterviewScript, SpeechSpeed } from '../models/interview-script.model';

const SPEED_RATES: Record<SpeechSpeed, number> = { slow: 0.85, normal: 1, fast: 1.2 };
const VOICE_PITCHES: Record<string, number> = { asha: 1.15, ravi: 0.75 };
const LANGUAGE_CODES: Record<string, string> = { English: 'en-IN', Hindi: 'hi-IN' };
const MAX_SPEECH_MS = 25000;

/** Uses the browser's built-in voice. The real product will play audio from our own AI server. */
@Injectable({ providedIn: 'root' })
export class VoiceService {
  readonly supported = 'speechSynthesis' in window;

  speak(text: string, script: InterviewScript, fallbackMs: number): Promise<void> {
    if (!this.supported) {
      return this.wait(fallbackMs);
    }
    const spoken = new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = LANGUAGE_CODES[script.language] ?? LANGUAGE_CODES['English'];
      utterance.rate = SPEED_RATES[script.speed];
      utterance.pitch = VOICE_PITCHES[script.voice] ?? 1;
      utterance.onend = () => resolve();
      utterance.onerror = () => void this.wait(fallbackMs).then(resolve);
      window.speechSynthesis.speak(utterance);
    });
    return Promise.race([spoken, this.wait(MAX_SPEECH_MS)]);
  }

  stop(): void {
    if (this.supported) {
      window.speechSynthesis.cancel();
    }
  }

  wait(milliseconds: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
  }
}
