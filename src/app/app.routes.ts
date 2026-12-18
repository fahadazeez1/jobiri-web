import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Router, Routes, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { ApplyPage } from './core/models/apply-page.model';
import { ApplicationFlowService } from './core/services/application-flow.service';
import { ApplicationService } from './core/services/application.service';
import { PageDataService } from './core/services/page-data.service';

/** Pages read their data from memory, so it has to arrive before they open. A failure shows its own message. */
const openAdmin = (): Observable<boolean> => inject(PageDataService).loadAdmin();
const openJobBoard = (): Observable<boolean> => inject(PageDataService).loadJobBoard();

const openApplication = (route: ActivatedRouteSnapshot): Observable<boolean> => {
  const jobId = route.paramMap.get('jobId') ?? '';
  inject(ApplicationService).openJob(jobId);
  return inject(PageDataService).loadApplication(jobId);
};

/** Sends people to the step they are allowed to take. Someone below a pass mark always lands on their status page. */
const stepGate = (route: ActivatedRouteSnapshot): boolean | UrlTree => {
  const flow = inject(ApplicationFlowService);
  const page = route.data['page'] as ApplyPage;
  return flow.canOpen(page) || inject(Router).createUrlTree(['/apply', route.parent?.paramMap.get('jobId'), flow.nextPage()]);
};

export const routes: Routes = [
  {
    path: '', pathMatch: 'full', title: 'Hiring Portal Demo',
    loadComponent: () => import('./pages/landing/landing.component').then((m) => m.Landing),
  },
  {
    path: 'login', title: 'Log in · Hiring Portal Demo',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.Login),
  },
  {
    path: 'register', title: 'Create a company account · Hiring Portal Demo',
    loadComponent: () => import('./pages/register/register.component').then((m) => m.Register),
  },
  {
    path: 'admin', canActivate: [openAdmin],
    loadComponent: () => import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard', title: 'Dashboard · Hiring Portal Demo',
        loadComponent: () => import('./pages/dashboard/dashboard.component').then((m) => m.Dashboard),
      },
      {
        path: 'jobs', title: 'Jobs · Hiring Portal Demo',
        loadComponent: () => import('./pages/job-list/job-list.component').then((m) => m.JobList),
      },
      {
        path: 'jobs/new', title: 'Post a job · Hiring Portal Demo',
        loadComponent: () => import('./pages/job-create/job-create.component').then((m) => m.JobCreate),
      },
      {
        path: 'jobs/:jobId/flow', title: 'Hiring flow · Hiring Portal Demo',
        loadComponent: () => import('./pages/flow-builder/flow-builder.component').then((m) => m.FlowBuilder),
      },
      {
        path: 'jobs/:jobId/assessment', title: 'Test questions · Hiring Portal Demo',
        loadComponent: () => import('./pages/assessment-setup/assessment-setup.component').then((m) => m.AssessmentSetupPage),
      },
      {
        path: 'jobs/:jobId/form', title: 'Form questions · Hiring Portal Demo',
        loadComponent: () => import('./pages/form-setup/form-setup.component').then((m) => m.FormSetupPage),
      },
      {
        path: 'jobs/:jobId/resume', title: 'Resume match · Hiring Portal Demo',
        loadComponent: () => import('./pages/resume-setup/resume-setup.component').then((m) => m.ResumeSetupPage),
      },
      {
        path: 'jobs/:jobId/coding', title: 'Coding questions · Hiring Portal Demo',
        loadComponent: () => import('./pages/coding-setup/coding-setup.component').then((m) => m.CodingSetupPage),
      },
      {
        path: 'jobs/:jobId/interview', title: 'AI interview setup · Hiring Portal Demo',
        loadComponent: () => import('./pages/interview-setup/interview-setup.component').then((m) => m.InterviewSetupPage),
      },
      {
        path: 'candidates', title: 'Candidates · Hiring Portal Demo',
        loadComponent: () => import('./pages/candidate-list/candidate-list.component').then((m) => m.CandidateList),
      },
      {
        path: 'candidates/:candidateId', title: 'Candidate report · Hiring Portal Demo',
        loadComponent: () => import('./pages/candidate-report/candidate-report.component').then((m) => m.CandidateReport),
      },
      {
        path: 'pipeline', title: 'Pipeline · Hiring Portal Demo',
        loadComponent: () => import('./pages/pipeline/pipeline.component').then((m) => m.Pipeline),
      },
      {
        path: 'interviews', title: 'Interviews · Hiring Portal Demo',
        loadComponent: () => import('./pages/interviews/interviews.component').then((m) => m.Interviews),
      },
      {
        path: 'messages', title: 'Messages · Hiring Portal Demo',
        loadComponent: () => import('./pages/messages/messages.component').then((m) => m.Messages),
      },
      {
        path: 'reports', title: 'Reports · Hiring Portal Demo',
        loadComponent: () => import('./pages/reports/reports.component').then((m) => m.Reports),
      },
      {
        path: 'shortlist', title: 'Shortlist · Hiring Portal Demo',
        loadComponent: () => import('./pages/shortlist/shortlist.component').then((m) => m.Shortlist),
      },
      {
        path: 'billing', title: 'Plan and billing · Hiring Portal Demo',
        loadComponent: () => import('./pages/billing/billing.component').then((m) => m.Billing),
      },
    ],
  },
  {
    path: 'jobs', title: 'Open jobs · Hiring Portal Demo', canActivate: [openJobBoard],
    loadComponent: () => import('./pages/open-jobs/open-jobs.component').then((m) => m.OpenJobs),
  },
  {
    path: 'apply/:jobId', canActivate: [openApplication],
    loadComponent: () => import('./layout/candidate-layout/candidate-layout.component').then((m) => m.CandidateLayout),
    children: [
      {
        path: '', pathMatch: 'full', title: 'Job opening · Hiring Portal Demo',
        loadComponent: () => import('./pages/public-job/public-job.component').then((m) => m.PublicJob),
      },
      {
        path: 'verify', title: 'Verify yourself · Hiring Portal Demo', data: { page: 'verify' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/verify/verify.component').then((m) => m.Verify),
      },
      {
        path: 'assessment', title: 'Assessment · Hiring Portal Demo', data: { page: 'assessment' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/assessment/assessment.component').then((m) => m.Assessment),
      },
      {
        path: 'form', title: 'Application form · Hiring Portal Demo', data: { page: 'form' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/candidate-form/candidate-form.component').then((m) => m.CandidateForm),
      },
      {
        path: 'resume', title: 'Your resume · Hiring Portal Demo', data: { page: 'resume' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/resume-match/resume-match.component').then((m) => m.ResumeMatch),
      },
      {
        path: 'coding', title: 'Coding test · Hiring Portal Demo', data: { page: 'coding' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/coding-test/coding-test.component').then((m) => m.CodingTest),
      },
      {
        path: 'details', title: 'Your details · Hiring Portal Demo', data: { page: 'details' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/application-form/application-form.component').then((m) => m.ApplicationForm),
      },
      {
        path: 'interview', title: 'AI interview · Hiring Portal Demo', data: { page: 'interview' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/interview-room/interview-room.component').then((m) => m.InterviewRoom),
      },
      {
        path: 'status', title: 'Application status · Hiring Portal Demo', data: { page: 'status' }, canActivate: [stepGate],
        loadComponent: () => import('./pages/application-status/application-status.component').then((m) => m.ApplicationStatus),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
