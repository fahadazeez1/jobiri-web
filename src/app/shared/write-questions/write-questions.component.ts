import { Component, computed, inject, input, output, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { finalize } from 'rxjs';
import { SetupType } from '../../core/models/job-setup.model';
import { JobService } from '../../core/services/job.service';
import { DotLoader } from '../dot-loader/dot-loader.component';

/** Asks the AI for a new set of questions from the job post. Nothing is stored until HR saves the page. */
@Component({
  selector: 'app-write-questions',
  imports: [NzButtonModule, NzPopconfirmModule, DotLoader],
  templateUrl: './write-questions.component.html',
  styles: `
    button { font-weight: 600; }
    svg { width: 18px; height: 18px; margin-right: 8px; fill: currentColor; }
  `,
})
export class WriteQuestions<Question extends { text?: string; label?: string; title?: string }> {
  private readonly jobService = inject(JobService);
  private readonly message = inject(NzMessageService);

  readonly jobId = input.required<string>();
  readonly type = input.required<SetupType>();
  readonly questions = input.required<Question[]>();
  readonly written = output<Question[]>();

  protected readonly writing = signal(false);
  protected readonly label = computed(() => (this.questions().length ? 'Write new questions with AI' : 'Write questions with AI'));

  protected write(): void {
    const avoid = this.questions().map(({ text, label, title }) => text ?? label ?? title ?? '').filter(Boolean);
    this.writing.set(true);
    this.jobService.writeQuestions<Question>(this.jobId(), this.type(), avoid).pipe(finalize(() => this.writing.set(false))).subscribe((questions) => {
      this.written.emit(questions);
      this.message.info('Read each question and its answer before you save');
    });
  }
}
