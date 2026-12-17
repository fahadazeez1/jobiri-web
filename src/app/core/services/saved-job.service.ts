import { Injectable, inject } from '@angular/core';
import { DemoStoreService } from './demo-store.service';

const NONE: string[] = [];

/** Jobs a candidate marked to come back to. */
@Injectable({ providedIn: 'root' })
export class SavedJobService {
  private readonly state = inject(DemoStoreService).savedSignal<string[]>('saved-jobs', NONE);
  readonly savedIds = this.state.asReadonly();

  toggle(jobId: string): void {
    this.state.update((ids) => (ids.includes(jobId) ? ids.filter((id) => id !== jobId) : [...ids, jobId]));
  }
}
