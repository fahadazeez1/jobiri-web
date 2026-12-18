import { Component, computed, effect, inject, model, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { finalize } from 'rxjs';
import { Candidate } from '../../core/models/candidate.model';
import { MeetingMode } from '../../core/models/scheduled-interview.model';
import { ActivityService } from '../../core/services/activity.service';
import { HelperService } from '../../core/services/helper.service';
import { MasterLookupService } from '../../core/services/master-lookup.service';
import { MeetingService } from '../../core/services/meeting.service';
import { Avatar } from '../avatar/avatar.component';
import { DotLoader } from '../dot-loader/dot-loader.component';

const START_TIMES = ['10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'];
const LENGTHS = [30, 45, 60];
const MS_PER_DAY = 86_400_000;

@Component({
  selector: 'app-schedule-interview',
  imports: [FormsModule, NzButtonModule, NzDatePickerModule, NzModalModule, NzSelectModule, Avatar, DotLoader],
  template: `
    <nz-modal [nzVisible]="candidate() !== null" nzTitle="Schedule an interview" [nzFooter]="null" (nzOnCancel)="candidate.set(null)">
      <ng-container *nzModalContent>
        @if (candidate(); as person) {
          <div class="who"><app-avatar [name]="person.name" /><div><strong>{{ person.name }}</strong><span>{{ person.currentRole }}</span></div></div>
          <div class="grid">
            <label (click)="$event.preventDefault()"><span>Round</span><nz-select [(ngModel)]="round" [nzOptions]="rounds" /></label>
            <label (click)="$event.preventDefault()"><span>Interviewer</span><nz-select [(ngModel)]="interviewer" [nzOptions]="interviewers" /></label>
            <label><span>Date</span><nz-date-picker [(ngModel)]="date" nzFormat="d MMM yyyy" [nzDisabledDate]="isPast" [nzAllowClear]="false" /></label>
            <label (click)="$event.preventDefault()"><span>How</span><nz-select [(ngModel)]="mode" [nzOptions]="modes" /></label>
            <label (click)="$event.preventDefault()"><span>Length</span><nz-select [(ngModel)]="minutes" [nzOptions]="lengths" /></label>
          </div>
          <p class="label">Start time</p>
          <div class="slots" role="group" aria-label="Start time">
            @for (slot of slots(); track slot.time) {
              <button type="button" class="num" [class.chosen]="slot.time === time()" [attr.aria-pressed]="slot.time === time()" [disabled]="slot.busy" (click)="time.set(slot.time)">{{ slot.time }}</button>
            }
          </div>
          <p class="muted small">Crossed-out times are already booked for {{ interviewer() }}.</p>
          <div class="actions end">
            <button nz-button (click)="candidate.set(null)">Cancel</button>
            <button nz-button nzType="primary" [disabled]="saving() || !time()" (click)="save(person)">
              @if (saving()) {
                <app-dot-loader />
              } @else {
                Schedule interview
              }
            </button>
          </div>
        }
      </ng-container>
    </nz-modal>
  `,
  styles: `
    .who { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
    .who strong, .who span { display: block; }
    .who div span { color: var(--ink-soft); font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    label { display: grid; gap: 4px; }
    label > span, .label { font-size: 13px; font-weight: 500; }
    .label { margin: 16px 0 6px; }
    .slots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 10px; }
    .slots button { padding: 7px 0; border: 1px solid var(--line-strong); border-radius: 2px; background: var(--surface); color: var(--ink); cursor: pointer; }
    .slots button:hover:not(:disabled) { border-color: var(--brand); }
    .slots .chosen { border-color: var(--brand); background: var(--brand); color: #fff; }
    .slots button:disabled { background: var(--ground); color: #9ca3af; text-decoration: line-through; cursor: not-allowed; }
    .end { justify-content: flex-end; margin-top: 20px; }
    @media (max-width: 520px) { .grid { grid-template-columns: 1fr; } .slots { grid-template-columns: repeat(4, 1fr); } }
  `,
})
export class ScheduleInterview {
  private readonly lookup = inject(MasterLookupService);
  private readonly meetingService = inject(MeetingService);
  private readonly activityService = inject(ActivityService);
  private readonly message = inject(NzMessageService);
  private readonly helper = inject(HelperService);

  readonly candidate = model.required<Candidate | null>();

  protected readonly rounds = this.lookup.getLookup('interviewRound');
  protected readonly interviewers = this.lookup.getLookup('interviewer');
  protected readonly modes = this.lookup.getLookup('meetingMode');
  protected readonly lengths = LENGTHS.map((value) => ({ label: `${value} minutes`, value }));

  protected readonly round = signal(this.rounds[0].value);
  protected readonly interviewer = signal(this.interviewers[0].value);
  protected readonly mode = signal<MeetingMode>('Video call');
  protected readonly minutes = signal(LENGTHS[1]);
  protected readonly date = signal(new Date());
  protected readonly time = signal('');
  protected readonly saving = signal(false);

  private readonly day = computed(() => this.helper.toDay(this.date().toISOString()));
  protected readonly slots = computed(() =>
    START_TIMES.map((time) => ({ time, busy: this.meetingService.isBusy(this.interviewer(), this.day(), time) })),
  );
  protected readonly isPast = (date: Date): boolean => this.helper.daysSince(date.toISOString()) > 0;

  constructor() {
    effect(() => {
      if (this.candidate()) {
        untracked(() => this.date.set(new Date(Date.now() + MS_PER_DAY)));
      }
    });
    effect(() => {
      const free = this.slots().filter((slot) => !slot.busy);
      untracked(() => {
        if (!free.some((slot) => slot.time === this.time())) {
          this.time.set(free[0]?.time ?? '');
        }
      });
    });
  }

  protected save(person: Candidate): void {
    this.saving.set(true);
    this.meetingService
      .schedule({
        candidateId: person.id, date: this.day(), time: this.time(), minutes: this.minutes(),
        round: this.round(), interviewer: this.interviewer(), mode: this.mode(),
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe((meeting) => {
        this.activityService.log('calendar', 'neutral', `${meeting.round} booked with ${person.name}`, person.id);
        this.message.success(`${meeting.round} booked with ${person.name}`);
        this.candidate.set(null);
      });
  }
}
