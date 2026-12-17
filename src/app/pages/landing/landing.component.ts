import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { CandidateService } from '../../core/services/candidate.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { Brand } from '../../shared/brand/brand.component';
import { FlowRibbon } from '../../shared/flow-ribbon/flow-ribbon.component';
import { FlowTrack } from '../../shared/flow-track/flow-track.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';

const FINALISTS = 2;

@Component({
  selector: 'app-landing',
  imports: [RouterLink, NzButtonModule, NzIconModule, Avatar, Brand, FlowRibbon, FlowTrack, ScoreBadge],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class Landing {
  private readonly candidateService = inject(CandidateService);

  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly stages = this.candidateService.stageCounts(ConstantExtension.DEFAULT_JOB_ID);
  protected readonly finalists = this.candidateService.ranked(ConstantExtension.DEFAULT_JOB_ID)
    .filter((candidate) => candidate.stage === 'shortlisted')
    .slice(0, FINALISTS);
  protected readonly best = this.finalists[0];
  protected readonly bestAnswer = this.best?.interview?.answers[0];

  protected readonly tools = [
    { icon: 'project', title: 'A board for every job', text: 'Drag people from invited to selected. Everyone on your team sees the same picture.' },
    { icon: 'filter', title: 'Search that reads skills', text: 'Filter by skill, experience, notice period, city and salary, across every job at once.' },
    { icon: 'calendar', title: 'Interviews in one calendar', text: 'Book a round in seconds. Jobiri shows which times your interviewers are busy.' },
    { icon: 'message', title: 'Chat with candidates', text: 'Answer questions and send reminders next to their scores, with no lost email threads.' },
  ];
  protected readonly steps = [
    { title: 'Post the job', text: 'Write the job description, choose the steps, and set a pass mark for each one.' },
    { title: 'Share one link', text: 'Put it on LinkedIn, a job board or WhatsApp. Anyone with the link can apply.' },
    { title: 'Let the AI interview', text: 'It asks your questions by video or phone, follows up, and rates the skills you chose.' },
    { title: 'Decide', text: 'You get a short list with resumes, recordings, answers and scores. The final choice is yours.' },
  ];
}
