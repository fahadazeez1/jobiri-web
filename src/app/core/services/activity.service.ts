import { Injectable, inject } from '@angular/core';
import { ACTIVITIES } from '../data/mock-activity';
import { Activity } from '../models/activity.model';
import { DemoStoreService } from './demo-store.service';

const MAX_ITEMS = 40;

/** Recent events, newest first. Shown on the dashboard and under the bell. */
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly state = inject(DemoStoreService).savedSignal<Activity[]>('activity', ACTIVITIES);
  readonly activities = this.state.asReadonly();

  log(icon: string, tone: Activity['tone'], text: string, candidateId: string | null): void {
    const item: Activity = { id: `a${Date.now()}`, icon, tone, text, at: new Date().toISOString(), candidateId };
    this.state.update((items) => [item, ...items].slice(0, MAX_ITEMS));
  }
}
