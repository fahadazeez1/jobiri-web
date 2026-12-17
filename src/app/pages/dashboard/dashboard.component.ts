import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Params, RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { daysFromToday } from '../../core/data/mock-dates';
import { ActivityService } from '../../core/services/activity.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { CandidateService } from '../../core/services/candidate.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MeetingService } from '../../core/services/meeting.service';
import { MessageService } from '../../core/services/message.service';
import { ActivityFeed } from '../../shared/activity-feed/activity-feed.component';
import { Avatar } from '../../shared/avatar/avatar.component';
import { BarList } from '../../shared/bar-list/bar-list.component';
import { ColumnChart } from '../../shared/column-chart/column-chart.component';
import { FlowRibbon } from '../../shared/flow-ribbon/flow-ribbon.component';
import { JobIcon } from '../../shared/job-icon/job-icon.component';
import { StatTile } from '../../shared/stat-tile/stat-tile.component';

interface AttentionItem {
  icon: string;
  title: string;
  detail: string;
  action: string;
  link: string[];
  params: Params;
}

const TREND_DAYS = 21;
const WEEK = 7;
const MAX_ATTENTION = 5;
const MAX_ACTIVITY = 6;
const CLOSING_SOON_DAYS = 5;

@Component({
  selector: 'app-dashboard',
  imports: [
    FormsModule, RouterLink, NzButtonModule, NzIconModule, NzSelectModule, NzTableModule, ActivityFeed, Avatar, BarList,
    ColumnChart, FlowRibbon, JobIcon, StatTile,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class Dashboard {
  private readonly jobService = inject(JobService);
  private readonly candidateService = inject(CandidateService);
  private readonly analytics = inject(AnalyticsService);
  private readonly helper = inject(HelperService);
  private readonly activityService = inject(ActivityService);
  private readonly messageService = inject(MessageService);
  private readonly meetingService = inject(MeetingService);

  protected readonly firstName = ConstantExtension.ADMIN_NAME.split(' ')[0];
  protected readonly greeting = this.greet(new Date().getHours());
  protected readonly selectedJobId = signal(ConstantExtension.ALL);
  protected readonly jobOptions = this.jobService.jobOptionsWithAll;
  protected readonly jobParams = computed<Params>(() => ({ job: this.selectedJobId() }));
  protected readonly stages = computed(() => this.candidateService.stageCounts(this.selectedJobId()));

  protected readonly today = computed(() => {
    const date = daysFromToday(0);
    return this.meetingService.views().filter((meeting) => meeting.date === date);
  });
  protected readonly dayLine = computed(() => {
    const meetings = this.today().length;
    const unread = this.messageService.unreadCount();
    return `${meetings || 'No'} ${meetings === 1 ? 'interview' : 'interviews'} today and ${unread || 'no'} unread ${unread === 1 ? 'message' : 'messages'}.`;
  });

  protected readonly trendDays = TREND_DAYS;
  protected readonly week = WEEK;
  protected readonly trend = computed(() => this.analytics.appliedByDay(TREND_DAYS));
  protected readonly sources = computed(() =>
    this.analytics.bySource().map((source) => ({
      label: source.name,
      value: source.applied,
      hint: `${source.applied} applied, ${source.shortlisted} shortlisted`,
    })),
  );

  protected readonly tiles = computed(() => {
    const totals = this.analytics.totals();
    const daily = this.trend().map((point) => point.value);
    const thisWeek = daily.slice(-WEEK).reduce((sum, value) => sum + value, 0);
    const live = this.jobService.jobs().filter((job) => job.status === 'live');
    const openings = live.reduce((sum, job) => sum + job.openings, 0);
    return [
      { label: 'Live jobs', value: live.length, note: `${openings} people to hire`, icon: 'file-text', trend: [] },
      { label: 'Applied this week', value: thisWeek, note: 'Last 3 weeks', icon: 'user-add', trend: daily },
      { label: 'AI interviews done', value: totals.interviewed, note: `Average score ${totals.averageInterview.toFixed(1)} out of 10`, icon: 'audio', trend: [] },
      { label: 'Screening time saved', value: `${totals.hoursSaved} h`, note: `At ${this.analytics.minutesPerCall} minutes a call`, icon: 'clock-circle', trend: [] },
    ];
  });

  protected readonly activities = computed(() => this.activityService.activities().slice(0, MAX_ACTIVITY));

  protected readonly jobRows = computed(() =>
    this.jobService.jobs().filter((job) => job.status === 'live').map((job) => {
      const counts = this.candidateService.stageCounts(job.id);
      const daysLeft = job.closesOn ? -this.helper.daysSince(job.closesOn) : null;
      return {
        job,
        took: counts[0].count,
        passed: counts[1].count,
        interviewed: counts[2].count,
        shortlisted: counts[4].count,
        closes: daysLeft === null ? 'No end date' : daysLeft <= 0 ? 'Closes today' : `${daysLeft} days left`,
        closingSoon: daysLeft !== null && daysLeft <= CLOSING_SOON_DAYS,
      };
    }),
  );

  protected readonly attention = computed<AttentionItem[]>(() => {
    const flagged: AttentionItem[] = this.candidateService
      .candidates()
      .filter((candidate) => candidate.stage === 'interview-passed' && candidate.interview?.risk === 'high')
      .map((candidate) => ({
        icon: 'warning',
        title: `Review ${candidate.name}'s interview`,
        detail: `Scored ${candidate.interview?.overall}, but has ${candidate.interview?.flags.length} cheating flags`,
        action: 'Review',
        link: ['/admin/candidates', candidate.id],
        params: {},
      }));
    const drafts: AttentionItem[] = this.jobService
      .jobs()
      .filter((job) => job.status === 'draft')
      .map((job) => ({
        icon: 'edit',
        title: `${job.title} is still a draft`,
        detail: 'Check the hiring flow, then publish it',
        action: 'Finish',
        link: ['/admin/jobs', job.id, 'flow'],
        params: {},
      }));
    const waiting: AttentionItem[] = this.jobRows()
      .map(({ job }) => ({
        job,
        count: this.candidateService.forJob(job.id).filter((candidate) => candidate.stage === 'interview-invited').length,
      }))
      .filter((entry) => entry.count > 0)
      .sort((first, second) => second.count - first.count)
      .map(({ job, count }) => ({
        icon: 'clock-circle',
        title: `${count} ${count === 1 ? 'person has' : 'people have'} not taken the AI interview`,
        detail: job.title,
        action: 'See who',
        link: ['/admin/candidates'],
        params: { job: job.id, stage: 'interview-invited' },
      }));
    return [...flagged, ...drafts, ...waiting].slice(0, MAX_ATTENTION);
  });

  private greet(hour: number): string {
    if (hour < 12) {
      return 'Good morning';
    }
    return hour < 17 ? 'Good afternoon' : 'Good evening';
  }
}
