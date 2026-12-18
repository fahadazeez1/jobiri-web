import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { LANDING_ANSWER, LANDING_FINALISTS, LANDING_STAGES } from '../../core/data/landing-sample';
import { Avatar } from '../../shared/avatar/avatar.component';
import { Brand } from '../../shared/brand/brand.component';
import { FlowRibbon } from '../../shared/flow-ribbon/flow-ribbon.component';
import { FlowTrack } from '../../shared/flow-track/flow-track.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, NzButtonModule, NzIconModule, Avatar, Brand, FlowRibbon, FlowTrack, ScoreBadge],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class Landing {
  protected readonly organisation = ConstantExtension.ORGANISATION;
  protected readonly stages = LANDING_STAGES;
  protected readonly finalists = LANDING_FINALISTS;
  protected readonly best = LANDING_FINALISTS[0];
  protected readonly bestAnswer = LANDING_ANSWER;

  protected readonly tools = [
    { icon: 'project', title: 'A board for every job', text: 'Drag people from invited to selected. Everyone on your team sees the same picture.' },
    { icon: 'filter', title: 'Search that reads skills', text: 'Filter by skill, experience, notice period, city and salary, across every job at once.' },
    { icon: 'calendar', title: 'Interviews in one calendar', text: 'Book a round in seconds. The calendar shows which times your interviewers are busy.' },
    { icon: 'message', title: 'Chat with candidates', text: 'Answer questions and send reminders next to their scores, with no lost email threads.' },
  ];
  protected readonly steps = [
    { title: 'Post the job', text: 'Write the job description, choose the steps, and set a pass mark for each one.' },
    { title: 'Share one link', text: 'Put it on LinkedIn, a job board or WhatsApp. Anyone with the link can apply.' },
    { title: 'Let the AI interview', text: 'It asks your questions by video, follows up, and rates the skills you chose.' },
    { title: 'Decide', text: 'You get a short list with resumes, answers and scores. The final choice is yours.' },
  ];
}
