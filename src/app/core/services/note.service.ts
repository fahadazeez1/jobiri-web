import { Injectable, inject } from '@angular/core';
import { ConstantExtension } from '../constants/constant-extension';
import { NOTES } from '../data/mock-activity';
import { CandidateNote } from '../models/candidate-note.model';
import { DemoStoreService } from './demo-store.service';

/** Private notes the hiring team writes about a candidate. */
@Injectable({ providedIn: 'root' })
export class NoteService {
  private readonly state = inject(DemoStoreService).savedSignal<Record<string, CandidateNote[]>>('notes', NOTES);

  forCandidate(candidateId: string): CandidateNote[] {
    return this.state()[candidateId] ?? [];
  }

  add(candidateId: string, text: string): void {
    const note: CandidateNote = { author: ConstantExtension.ADMIN_NAME, text: text.trim(), at: new Date().toISOString() };
    this.state.update((notes) => ({ ...notes, [candidateId]: [note, ...(notes[candidateId] ?? [])] }));
  }
}
