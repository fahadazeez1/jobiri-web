import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NzAutocompleteModule, NzAutocompleteOptionComponent } from 'ng-zorro-antd/auto-complete';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { ActivityService } from '../../core/services/activity.service';
import { CandidateService } from '../../core/services/candidate.service';
import { JobService } from '../../core/services/job.service';
import { MessageService } from '../../core/services/message.service';
import { PageDataService } from '../../core/services/page-data.service';
import { ActivityFeed } from '../../shared/activity-feed/activity-feed.component';
import { Avatar } from '../../shared/avatar/avatar.component';
import { Brand } from '../../shared/brand/brand.component';

interface NavItem {
  label: string;
  icon: string;
  path: string;
}

interface SearchResult {
  path: string;
  title: string;
  detail: string;
  icon: string;
}

const MIN_SEARCH = 2;
const MAX_PEOPLE = 6;
const MAX_JOBS = 3;
const MAX_NEWS = 6;

@Component({
  selector: 'app-admin-layout',
  imports: [
    FormsModule, RouterLink, RouterLinkActive, RouterOutlet, NzAutocompleteModule, NzButtonModule, NzDropdownModule,
    NzIconModule, NzInputModule, ActivityFeed, Avatar, Brand,
  ],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  host: { '(document:visibilitychange)': 'onVisibilityChange()' },
})
export class AdminLayout {
  private readonly router = inject(Router);
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  private readonly activityService = inject(ActivityService);
  private readonly pageData = inject(PageDataService);

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly adminName = ConstantExtension.ADMIN_NAME;
  protected readonly unread = inject(MessageService).unreadCount;
  protected readonly news = computed(() => this.activityService.activities().slice(0, MAX_NEWS));
  protected readonly seenNews = signal(false);

  protected readonly groups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', icon: 'home', path: '/admin/dashboard' },
        { label: 'Reports', icon: 'bar-chart', path: '/admin/reports' },
      ],
    },
    {
      title: 'Hiring',
      items: [
        { label: 'Jobs', icon: 'file-text', path: '/admin/jobs' },
        { label: 'Pipeline', icon: 'project', path: '/admin/pipeline' },
        { label: 'Candidates', icon: 'team', path: '/admin/candidates' },
        { label: 'Shortlist', icon: 'star', path: '/admin/shortlist' },
      ],
    },
    {
      title: 'Talk',
      items: [
        { label: 'Interviews', icon: 'calendar', path: '/admin/interviews' },
        { label: 'Messages', icon: 'message', path: '/admin/messages' },
      ],
    },
    {
      title: 'Account',
      items: [{ label: 'Plan and billing', icon: 'credit-card', path: '/admin/billing' }],
    },
  ];
  protected readonly messagesPath = '/admin/messages';

  protected readonly search = signal('');
  protected readonly results = computed<SearchResult[]>(() => {
    const term = this.search().trim().toLowerCase();
    if (term.length < MIN_SEARCH) {
      return [];
    }
    const jobs = this.jobService.jobs();
    const titles = new Map(jobs.map((job) => [job.id, job.title]));
    const foundJobs = jobs
      .filter((job) => job.title.toLowerCase().includes(term))
      .slice(0, MAX_JOBS)
      .map((job) => ({ path: `/admin/pipeline?job=${job.id}`, title: job.title, detail: `Job in ${job.location}`, icon: 'file-text' }));
    const foundPeople = this.candidateService
      .candidates()
      .filter((candidate) => `${candidate.name} ${candidate.email}`.toLowerCase().includes(term))
      .slice(0, MAX_PEOPLE)
      .map((candidate) => ({
        path: `/admin/candidates/${candidate.id}`, title: candidate.name, detail: titles.get(candidate.jobId) ?? '', icon: 'user',
      }));
    return [...foundJobs, ...foundPeople];
  });

  /** Shows new applicants and scores when HR comes back to this tab. */
  protected onVisibilityChange(): void {
    if (!document.hidden) {
      this.pageData.refreshPeople();
    }
  }

  protected openResult(option: NzAutocompleteOptionComponent): void {
    this.search.set('');
    void this.router.navigateByUrl(String(option.nzValue));
  }
}
