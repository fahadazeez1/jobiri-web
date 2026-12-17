import { Injectable } from '@angular/core';
import {
  CITIES, DEPARTMENTS, EMPLOYMENT_TYPES, EXPERIENCE_LEVELS, INTEGRITY_CHECKS, INTERVIEWERS, INTERVIEW_ROUNDS, LANGUAGES, MEETING_MODES,
  NOTICE_PERIODS, PERKS, SKILLS, SOURCES, VOICES, WORK_MODES,
} from '../data/mock-data';
import { LookupItem } from '../models/lookup-item.model';

export type LookupType =
  | 'department' | 'workMode' | 'employmentType' | 'experience' | 'skill' | 'language' | 'noticePeriod' | 'integrityCheck' | 'voice'
  | 'source' | 'city' | 'perk' | 'interviewer' | 'interviewRound' | 'meetingMode';

const LOOKUPS: Record<LookupType, LookupItem[]> = {
  department: DEPARTMENTS,
  workMode: WORK_MODES,
  employmentType: EMPLOYMENT_TYPES,
  experience: EXPERIENCE_LEVELS,
  skill: SKILLS,
  language: LANGUAGES,
  noticePeriod: NOTICE_PERIODS,
  integrityCheck: INTEGRITY_CHECKS,
  voice: VOICES,
  source: SOURCES,
  city: CITIES,
  perk: PERKS,
  interviewer: INTERVIEWERS,
  interviewRound: INTERVIEW_ROUNDS,
  meetingMode: MEETING_MODES,
};

@Injectable({ providedIn: 'root' })
export class MasterLookupService {
  getLookup(type: LookupType): LookupItem[] {
    return LOOKUPS[type];
  }
}
