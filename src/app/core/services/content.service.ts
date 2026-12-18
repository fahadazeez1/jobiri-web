import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AppContent, Lookups } from '../models/app-content.model';

const EMPTY_LOOKUPS: Lookups = {
  department: [], workMode: [], employmentType: [], experience: [], skill: [], language: [], noticePeriod: [], integrityCheck: [], voice: [],
  source: [], city: [], perk: [], interviewer: [], interviewRound: [], meetingMode: [], jobLevel: [],
};
const EMPTY: AppContent = {
  lookups: EMPTY_LOOKUPS, plans: [], invoices: [], messageTemplates: [], codingLibrary: [], suggestedFormQuestions: [],
  suggestedTestQuestions: [], suggestedQuestions: [],
};

/** Dropdown lists, plans, message templates and question suggestions. */
@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly http = inject(HttpClient);
  private readonly state = signal<AppContent>(EMPTY);
  readonly content = this.state.asReadonly();

  load(): Observable<AppContent> {
    return this.http.get<AppContent>('/api/content').pipe(tap((content) => this.state.set(content)));
  }

  /** Candidates get the dropdown lists only. Suggestions hold expected answers. */
  loadLookups(): Observable<Lookups> {
    return this.http.get<Lookups>('/api/content/lookups').pipe(tap((lookups) => this.state.update((content) => ({ ...content, lookups }))));
  }
}
