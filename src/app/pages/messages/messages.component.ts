import { Component, ElementRef, computed, effect, inject, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { debounceTime } from 'rxjs';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Candidate } from '../../core/models/candidate.model';
import { CandidateService } from '../../core/services/candidate.service';
import { ContentService } from '../../core/services/content.service';
import { HelperService } from '../../core/services/helper.service';
import { JobService } from '../../core/services/job.service';
import { MessageService } from '../../core/services/message.service';
import { Avatar } from '../../shared/avatar/avatar.component';
import { FlowTrack } from '../../shared/flow-track/flow-track.component';
import { ScheduleInterview } from '../../shared/schedule-interview/schedule-interview.component';
import { ScoreBadge } from '../../shared/score-badge/score-badge.component';
import { StageTag } from '../../shared/stage-tag/stage-tag.component';

@Component({
  selector: 'app-messages',
  imports: [FormsModule, RouterLink, NzButtonModule, NzIconModule, NzInputModule, Avatar, FlowTrack, ScheduleInterview, ScoreBadge, StageTag],
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.scss',
})
export class Messages {
  private readonly contentService = inject(ContentService);
  private readonly messageService = inject(MessageService);
  private readonly candidateService = inject(CandidateService);
  private readonly jobService = inject(JobService);
  protected readonly helper = inject(HelperService);
  private readonly threadEnd = viewChild<ElementRef<HTMLElement>>('threadEnd');

  /** Opens this person's chat, or starts a new one. */
  readonly candidate = input<string>();

  protected readonly templates = this.contentService.content().messageTemplates;
  protected readonly draft = signal('');
  protected readonly scheduling = signal<Candidate | null>(null);
  protected readonly search = signal('');
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(ConstantExtension.SEARCH_DEBOUNCE_MS)),
    { initialValue: '' },
  );

  protected readonly openId = linkedSignal<string>(
    () => this.candidate() ?? untracked(() => this.messageService.conversations()[0]?.candidateId ?? ''),
  );

  protected readonly chats = computed(() => {
    const term = this.debouncedSearch().trim().toLowerCase();
    const people = new Map(this.candidateService.candidates().map((person) => [person.id, person]));
    return this.messageService.conversations().flatMap((chat) => {
      const person = people.get(chat.candidateId);
      const last = chat.messages.at(-1);
      return person && last && person.name.toLowerCase().includes(term)
        ? [{ person, unread: chat.unread, preview: `${last.from === 'hr' ? 'You: ' : ''}${last.text}`, when: this.helper.timeAgo(last.at) }]
        : [];
    });
  });

  protected readonly person = computed(() => this.candidateService.findCandidate(this.openId()));
  protected readonly jobTitle = computed(() => this.jobService.findJob(this.person()?.jobId ?? '')?.title ?? '');
  protected readonly thread = computed(() =>
    (this.messageService.find(this.openId())?.messages ?? []).map((message) => ({ ...message, when: this.helper.timeAgo(message.at) })),
  );

  constructor() {
    effect(() => {
      const id = this.openId();
      untracked(() => this.messageService.markRead(id));
    });
    effect(() => {
      this.thread();
      this.threadEnd()?.nativeElement.scrollIntoView({ block: 'nearest' });
    });
  }

  protected send(): void {
    if (this.helper.isEmpty(this.draft())) {
      return;
    }
    this.messageService.send([this.openId()], this.draft()).subscribe(() => this.draft.set(''));
  }

  /** Enter sends. Shift and Enter adds a line. */
  protected onEnter(event: Event): void {
    if (event instanceof KeyboardEvent && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }
}
