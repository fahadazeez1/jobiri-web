import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSegmentedModule } from 'ng-zorro-antd/segmented';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ChartPoint } from '../../core/models/chart-point.model';
import { AnalyticsService, GroupResult } from '../../core/services/analytics.service';
import { CandidateService } from '../../core/services/candidate.service';
import { BarList } from '../../shared/bar-list/bar-list.component';
import { ColumnChart } from '../../shared/column-chart/column-chart.component';
import { StageFunnel } from '../../shared/stage-funnel/stage-funnel.component';
import { StatTile } from '../../shared/stat-tile/stat-tile.component';

const MIN_FOR_BEST = 10;

@Component({
  selector: 'app-reports',
  imports: [DecimalPipe, FormsModule, NzButtonModule, NzIconModule, NzSegmentedModule, NzTableModule, BarList, ColumnChart, StageFunnel, StatTile],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.scss',
})
export class Reports {
  private readonly analytics = inject(AnalyticsService);
  private readonly candidateService = inject(CandidateService);

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly days = signal(30);
  protected readonly ranges = [{ label: '14 days', value: 14 }, { label: '30 days', value: 30 }];
  protected readonly applied = computed(() => this.analytics.appliedByDay(this.days()));
  protected readonly stages = computed(() => this.candidateService.stageCounts(ConstantExtension.ALL));
  protected readonly jobs = this.analytics.byJob;
  protected readonly sources = this.analytics.bySource;
  protected readonly testScores = this.analytics.testScores;

  protected readonly tiles = computed(() => {
    const totals = this.analytics.totals();
    return [
      { label: 'Applicants', value: totals.applied, note: 'Across all jobs', icon: 'team' },
      { label: 'Passed the tests', value: this.share(totals.passedTest, totals.applied), note: `${totals.passedTest} people`, icon: 'form' },
      { label: 'Passed the AI interview', value: this.share(totals.passedInterview, totals.interviewed), note: `${totals.passedInterview} of ${totals.interviewed} interviewed`, icon: 'audio' },
      { label: 'Selected', value: totals.selected, note: `${totals.shortlisted} reached the shortlist`, icon: 'trophy' },
    ];
  });

  protected readonly skills = computed<ChartPoint[]>(() =>
    this.analytics.skillAverages().map(({ name, score }) => ({
      label: name, value: Math.round(score * 10) / 10, hint: `${name}: ${score.toFixed(1)} out of 10 on average`,
    })),
  );
  protected readonly sourceRates = computed<ChartPoint[]>(() =>
    [...this.sources()]
      .sort((first, second) => second.rate - first.rate)
      .map((source) => ({
        label: source.name,
        value: Math.round(source.rate * 10) / 10,
        hint: `${source.shortlisted} of ${source.applied} reached the shortlist`,
      })),
  );

  /** Small groups can look great by luck, so they are left out of the headline. */
  protected readonly finding = computed(() => {
    const best = this.sources()
      .filter((source) => source.applied >= MIN_FOR_BEST)
      .reduce<GroupResult | null>((top, source) => (!top || source.rate > top.rate ? source : top), null);
    return best ? `${best.name} brings the strongest people: ${best.shortlisted} of ${best.applied} reached a shortlist.` : '';
  });

  protected print(): void {
    window.print();
  }

  private share(part: number, whole: number): string {
    return whole ? `${Math.round((part / whole) * 100)}%` : '0%';
  }
}
