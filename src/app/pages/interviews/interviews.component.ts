import { formatDate } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { daysFromToday } from '../../core/data/mock-dates';
import { Candidate } from '../../core/models/candidate.model';
import { MeetingMode } from '../../core/models/scheduled-interview.model';
import { CandidateService } from '../../core/services/candidate.service';
import { JobService } from '../../core/services/job.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { MeetingService, MeetingView } from '../../core/services/meeting.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { ScheduleInterview } from '../../shared/schedule-interview/schedule-interview.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';

const DAYS_IN_WEEK = 7;
const MAX_READY = 8;
const MODE_ICONS: Record<MeetingMode, string> = { 'Video call': 'video-camera', 'Phone call': 'phone', 'In person': 'environment' };

@Component({
  selector: 'app-interviews',
  imports: [
    FormsModule, RouterLink, NzButtonModule, NzDropdownModule, NzIconModule, NzSelectModule, Avatar, ScheduleInterview, ScoreBadge,
  ],
  templateUrl: './interviews.component.html',
  styleUrl: './interviews.component.scss',
})
export class Interviews {
  private readonly meetingService = inject(MeetingService);
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly message = inject(NzMessageService);

  protected readonly scheduling = signal<Candidate | null>(null);
  protected readonly interviewer = signal(ConstantExtension.ALL);
  protected readonly interviewers = [
    { label: 'All interviewers', value: ConstantExtension.ALL },
    ...inject(MasterLookupService).getLookup('interviewer'),
  ];
  protected readonly week = signal(0);

  protected readonly days = computed(() => {
    const today = new Date().getDay();
    const monday = (today === 0 ? 1 - DAYS_IN_WEEK : 1 - today) + this.week() * DAYS_IN_WEEK;
    const byDate = new Map<string, MeetingView[]>();
    this.meetingService
      .views()
      .filter((meeting) => this.interviewer() === ConstantExtension.ALL || meeting.interviewer === this.interviewer())
      .forEach((meeting) => byDate.set(meeting.date, [...(byDate.get(meeting.date) ?? []), meeting]));
    return Array.from({ length: DAYS_IN_WEEK }, (_, index) => {
      const date = daysFromToday(monday + index);
      return {
        date,
        name: formatDate(date, 'EEE', 'en-US'),
        day: formatDate(date, 'd', 'en-US'),
        isToday: date === daysFromToday(0),
        meetings: (byDate.get(date) ?? []).map((meeting) => ({ ...meeting, icon: MODE_ICONS[meeting.mode] })),
      };
    });
  });

  protected readonly weekLabel = computed(() => {
    const days = this.days();
    return `${formatDate(days[0].date, 'd MMM', 'en-US')} to ${formatDate(days[DAYS_IN_WEEK - 1].date, 'd MMM y', 'en-US')}`;
  });
  protected readonly total = computed(() => this.days().reduce((sum, day) => sum + day.meetings.length, 0));

  /** On the shortlist, with no interview booked. */
  protected readonly ready = computed(() => {
    const booked = new Set(this.meetingService.views().map((meeting) => meeting.candidateId));
    const titles = new Map(this.jobService.jobs().map((job) => [job.id, job.title]));
    return this.candidateService
      .candidates()
      .filter((person) => (person.stage === 'shortlisted' || person.stage === 'interview-passed') && !booked.has(person.id))
      .sort((first, second) => (second.interview?.overall ?? 0) - (first.interview?.overall ?? 0))
      .slice(0, MAX_READY)
      .map((person) => ({ person, jobTitle: titles.get(person.jobId) ?? '' }));
  });

  protected finish(meeting: MeetingView): void {
    this.meetingService.setStatus(meeting.id, 'done').subscribe(() =>
      this.message.success(`Interview with ${meeting.candidate.name} marked as done`),
    );
  }

  protected cancel(meeting: MeetingView): void {
    this.meetingService.setStatus(meeting.id, 'cancelled').subscribe(() =>
      this.message.success(`Interview with ${meeting.candidate.name} cancelled`),
    );
  }
}
