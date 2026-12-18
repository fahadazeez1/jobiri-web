import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { CandidateNote } from '../models/candidate-note.model';

/** Private notes the hiring team writes about a candidate, newest first. */
@Injectable({ providedIn: 'root' })
export class NoteService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<CandidateNote[]>([]);

  load(): Observable<CandidateNote[]> {
    return this.http.get<CandidateNote[]>('/api/notes').pipe(tap((notes) => this.state.set(notes)));
  }

  forCandidate(candidateId: string): CandidateNote[] {
    return this.state().filter((note) => note.candidateId === candidateId);
  }

  add(candidateId: string, text: string): Observable<CandidateNote> {
    return this.http
      .post<CandidateNote>('/api/notes', { candidateId, text })
      .pipe(tap((note) => this.state.update((notes) => [note, ...notes])));
  }
}
