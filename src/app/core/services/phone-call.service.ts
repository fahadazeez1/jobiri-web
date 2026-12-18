import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, catchError, exhaustMap, map, timer } from 'rxjs';
import { InterviewStatus } from '../models/interview-access.model';
import { PhoneCall } from '../models/phone-call.model';
import { SILENT } from './api-error.interceptor';

const CHECK_EVERY_MS = 3000;
const BUSY: ReadonlySet<InterviewStatus> = new Set(['waiting', 'live', 'scoring']);

/** AI interviews by phone. */
@Injectable({ providedIn: 'root' })
export class PhoneCallService {
  private readonly http = inject(HttpClient);

  /** HR rings the candidate now. */
  call(candidateId: string, phone: string): Observable<PhoneCall> {
    return this.http.post<PhoneCall>(`/api/candidates/${candidateId}/phone-call`, { phone });
  }

  /** The candidate reached their interview. It rings on the first visit, and later only when they ask for it. */
  callOnArrival(candidateId: string, again: boolean): Observable<PhoneCall> {
    const options = { params: { again }, context: new HttpContext().set(SILENT, true) };
    return this.http.post<PhoneCall>(`/api/candidates/${candidateId}/phone-call/arrival`, null, options);
  }

  /** The latest call, checked every few seconds. Null when this person was never called. */
  watch(candidateId: string): Observable<PhoneCall | null> {
    return timer(0, CHECK_EVERY_MS).pipe(exhaustMap(() => this.latest(candidateId).pipe(catchError(() => EMPTY))));
  }

  isBusy(call: PhoneCall | null): boolean {
    return !!call && BUSY.has(call.status);
  }

  private latest(candidateId: string): Observable<PhoneCall | null> {
    return this.http
      .get<{ call: PhoneCall | null }>(`/api/candidates/${candidateId}/phone-call`, { context: new HttpContext().set(SILENT, true) })
      .pipe(map(({ call }) => call));
  }
}
