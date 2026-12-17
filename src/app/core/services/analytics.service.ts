import { Injectable, computed, inject } from '@angular/core';
import { formatDate } from '@angular/common';
import { daysFromToday } from '../data/mock-dates';
import { Candidate, CandidateStage, TEST_STAGES } from '../models/candidate.model';
import { ChartPoint } from '../models/chart-point.model';
import { CandidateService } from './candidate.service';
import { HelperService } from './helper.service';
import { JobService } from './job.service';

const GOOD_STAGES: ReadonlySet<CandidateStage> = new Set(['interview-passed', 'shortlisted', 'selected']);
const SHORTLIST_STAGES: ReadonlySet<CandidateStage> = new Set(['shortlisted', 'selected']);
const MINUTES_PER_SCREENING_CALL = 25;
const SCORE_BUCKETS = 10;

export interface GroupResult {
  name: string;
  applied: number;
  passedTest: number;
  interviewed: number;
  shortlisted: number;
  /** Share of applicants who reached the shortlist. */
  rate: number;
}

/** Every figure is counted from the candidate list, so the charts always agree with the tables. */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly helper = inject(HelperService);

  readonly totals = computed(() => {
    const totals = { applied: 0, passedTest: 0, interviewed: 0, passedInterview: 0, shortlisted: 0, selected: 0, interviewSeconds: 0, scoreSum: 0 };
    for (const candidate of this.candidateService.candidates()) {
      totals.applied++;
      totals.passedTest += TEST_STAGES.has(candidate.stage) ? 0 : 1;
      totals.passedInterview += GOOD_STAGES.has(candidate.stage) ? 1 : 0;
      totals.shortlisted += SHORTLIST_STAGES.has(candidate.stage) ? 1 : 0;
      totals.selected += candidate.stage === 'selected' ? 1 : 0;
      if (candidate.interview) {
        totals.interviewed++;
        totals.interviewSeconds += candidate.interview.durationSeconds;
        totals.scoreSum += candidate.interview.overall;
      }
    }
    return {
      ...totals,
      averageInterview: totals.interviewed ? totals.scoreSum / totals.interviewed : 0,
      interviewHours: Math.round(totals.interviewSeconds / 3600),
      hoursSaved: Math.round((totals.passedTest * MINUTES_PER_SCREENING_CALL) / 60),
    };
  });

  readonly minutesPerCall = MINUTES_PER_SCREENING_CALL;

  /** People who applied on each of the last days, oldest first. */
  appliedByDay(days: number, jobId: string | null = null): ChartPoint[] {
    const counts = new Map<string, number>();
    for (const candidate of this.candidateService.candidates()) {
      if (!jobId || candidate.jobId === jobId) {
        const day = this.helper.toDay(candidate.appliedOn);
        counts.set(day, (counts.get(day) ?? 0) + 1);
      }
    }
    return Array.from({ length: days }, (_, index) => {
      const date = daysFromToday(index - days + 1);
      const value = counts.get(date) ?? 0;
      return {
        label: formatDate(date, 'd MMM', 'en-US'),
        value,
        hint: `${formatDate(date, 'EEE, d MMM', 'en-US')}: ${value} ${value === 1 ? 'person' : 'people'} applied`,
      };
    });
  }

  readonly bySource = computed(() => this.group((candidate) => candidate.source));
  readonly byJob = computed(() => {
    const titles = new Map(this.jobService.jobs().map((job) => [job.id, job.title]));
    return this.group((candidate) => titles.get(candidate.jobId) ?? candidate.jobId);
  });

  readonly testScores = computed<ChartPoint[]>(() => {
    const counts = new Array<number>(SCORE_BUCKETS).fill(0);
    for (const { testScore } of this.candidateService.candidates()) {
      if (testScore !== null) {
        counts[Math.min(Math.floor(testScore), SCORE_BUCKETS - 1)]++;
      }
    }
    return counts.map((value, score) => {
      const label = score === SCORE_BUCKETS - 1 ? '9–10' : `${score}`;
      return { label, value, hint: `${value} people scored ${score === SCORE_BUCKETS - 1 ? '9 to 10' : `${score} to ${score}.9`}` };
    });
  });

  readonly skillAverages = computed(() => {
    const sums = new Map<string, { total: number; count: number }>();
    for (const candidate of this.candidateService.candidates()) {
      for (const rating of candidate.interview?.ratings ?? []) {
        const entry = sums.get(rating.name) ?? { total: 0, count: 0 };
        sums.set(rating.name, { total: entry.total + rating.score, count: entry.count + 1 });
      }
    }
    return [...sums].map(([name, { total, count }]) => ({ name, score: total / count }));
  });

  private group(keyOf: (candidate: Candidate) => string): GroupResult[] {
    const groups = new Map<string, GroupResult>();
    for (const candidate of this.candidateService.candidates()) {
      const name = keyOf(candidate);
      const entry = groups.get(name) ?? { name, applied: 0, passedTest: 0, interviewed: 0, shortlisted: 0, rate: 0 };
      entry.applied++;
      entry.passedTest += TEST_STAGES.has(candidate.stage) ? 0 : 1;
      entry.interviewed += candidate.interview ? 1 : 0;
      entry.shortlisted += SHORTLIST_STAGES.has(candidate.stage) ? 1 : 0;
      groups.set(name, entry);
    }
    return [...groups.values()]
      .map((entry) => ({ ...entry, rate: (entry.shortlisted / entry.applied) * 100 }))
      .sort((first, second) => second.applied - first.applied);
  }
}
