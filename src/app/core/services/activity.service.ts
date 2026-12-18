import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Activity } from '../models/activity.model';

/** Recent events, newest first. Shown on the dashboard and under the bell. */
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<Activity[]>([]);
  readonly activities = this.state.asReadonly();

  load(): Observable<Activity[]> {
    return this.http.get<Activity[]>('/api/activities').pipe(tap((activities) => this.state.set(activities)));
  }

  log(icon: string, tone: Activity['tone'], text: string, candidateId: string | null): void {
    this.http
      .post<Activity>('/api/activities', { icon, tone, text, candidateId })
      .subscribe((activity) => this.state.update((items) => [activity, ...items]));
  }
}
