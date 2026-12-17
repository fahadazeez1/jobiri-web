import { Injectable, inject } from '@angular/core';
import { Candidate } from '../models/candidate.model';
import { CandidateService } from './candidate.service';

const GROUP_SIZE = 3;
/** Very short answers look alike by chance. */
const MIN_GROUPS = 40;

export interface SimilarCode {
  name: string;
  percent: number;
}

/** Compares code with what other people sent for the same question. */
@Injectable({ providedIn: 'root' })
export class CodeSimilarityService {
  private readonly candidateService = inject(CandidateService);

  /** Null when the code is too short to compare fairly, or nobody else has sent any. */
  closest(jobId: string, ownId: string | null, title: string, code: string): SimilarCode | null {
    if (this.groups(code).size < MIN_GROUPS) {
      return null;
    }
    return this.candidateService
      .forJob(jobId)
      .filter((person) => person.id !== ownId)
      .flatMap((person) => this.codeFor(person, title).map((other) => ({ name: person.name, percent: this.percent(code, other) })))
      .reduce<SimilarCode | null>((best, next) => (!best || next.percent > best.percent ? next : best), null);
  }

  /** Looks at every run of three words or symbols, and counts how many both texts share. */
  percent(first: string, second: string): number {
    const left = this.groups(first);
    const right = this.groups(second);
    if (left.size < MIN_GROUPS || right.size < MIN_GROUPS) {
      return 0;
    }
    const shared = [...left].filter((group) => right.has(group)).length;
    return Math.round((shared / (left.size + right.size - shared)) * 100);
  }

  private codeFor(person: Candidate, title: string): string[] {
    return (person.coding?.answers ?? []).filter((answer) => answer.title === title).map((answer) => answer.code);
  }

  private groups(code: string): Set<string> {
    const words = code.replace(/\/\/.*$/gm, '').match(/\w+|[^\s\w]/g) ?? [];
    return new Set(words.slice(0, Math.max(words.length - GROUP_SIZE + 1, 0)).map((_, index) => words.slice(index, index + GROUP_SIZE).join(' ')));
  }
}
