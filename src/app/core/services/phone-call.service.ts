import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, catchError, exhaustMap, timer } from 'rxjs';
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

  /** Every call to this person, newest first, checked every few seconds. */
  watch(candidateId: string): Observable<PhoneCall[]> {
    const options = { context: new HttpContext().set(SILENT, true) };
    return timer(0, CHECK_EVERY_MS).pipe(
      exhaustMap(() => this.http.get<PhoneCall[]>(`/api/candidates/${candidateId}/phone-call`, options).pipe(catchError(() => EMPTY))),
    );
  }

  isBusy(call: PhoneCall | null): boolean {
    return !!call && BUSY.has(call.status);
  }

  /** Puts a call that just started on top of the list. */
  withCall(calls: PhoneCall[], call: PhoneCall): PhoneCall[] {
    return [call, ...calls.filter(({ interviewId }) => interviewId !== call.interviewId)];
  }
}
