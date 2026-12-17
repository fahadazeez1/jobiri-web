import { Injectable, inject } from '@angular/core';
import { ApplicationDraft } from '../models/application-draft.model';
import { IntegrityFlag } from '../models/integrity-flag.model';
import { DemoStoreService } from './demo-store.service';

const EMPTY_DRAFT: ApplicationDraft = {
  jobId: '', name: '', email: '', phone: '', candidateId: null, tabSwitches: 0, flags: [], code: {}, codingEndsAt: null,
};

/** Keeps one candidate's progress between the public pages. */
@Injectable({ providedIn: 'root' })
export class ApplicationService {
  private readonly state = inject(DemoStoreService).savedSignal<ApplicationDraft>('application', EMPTY_DRAFT, sessionStorage);

  readonly draft = this.state.asReadonly();

  /** Progress on one job must not carry over to another. */
  openJob(jobId: string): void {
    if (this.state().jobId !== jobId) {
      this.state.set({ ...EMPTY_DRAFT, jobId });
    }
  }

  /** Pass the candidate's id when they come back to an application they already began. */
  start(jobId: string, name: string, email: string, phone: string, candidateId: string | null): void {
    this.state.set({ ...EMPTY_DRAFT, jobId, name, email, phone, candidateId });
  }

  addFlag(flag: IntegrityFlag): void {
    this.state.update((draft) => ({ ...draft, flags: [...draft.flags, flag] }));
  }

  /** Call after a step is sent. The flags now belong to the candidate, and the next step counts its own. */
  stepSent(candidateId: string): void {
    this.update({ candidateId, flags: [], tabSwitches: 0, code: {}, codingEndsAt: null });
  }

  update(changes: Partial<ApplicationDraft>): void {
    this.state.update((draft) => ({ ...draft, ...changes }));
  }
}
