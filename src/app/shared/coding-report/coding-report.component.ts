import { Component, computed, inject, input, signal } from '@angular/core';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ConstantExtension } from '../../core/constants/constant-extension';
import { Candidate } from '../../core/models/candidate.model';
import { CodeSimilarityService } from '../../core/services/code-similarity.service';
import { JobService } from '../../core/services/job.service';
import { CodeEditor } from '../code-editor/code-editor.component';
import { TestResults } from '../test-results/test-results.component';

/** HR's view of one person's coding test: their code next to the expected answer. */
@Component({
  selector: 'app-coding-report',
  imports: [NzButtonModule, NzIconModule, CodeEditor, TestResults],
  templateUrl: './coding-report.component.html',
  styleUrl: './coding-report.component.scss',
})
export class CodingReport {
  private readonly jobService = inject(JobService);
  private readonly similarity = inject(CodeSimilarityService);

  readonly person = input.required<Candidate>();

  protected readonly comparing = signal<string | null>(null);
  protected readonly passMark = computed(() => this.jobService.passMark(this.person().jobId, 'coding-test'));
  protected readonly coding = computed(() => this.person().coding);
  protected readonly rows = computed(() =>
    (this.coding()?.answers ?? []).map((answer) => {
      const closest = this.similarity.closest(this.person().jobId, this.person().id, answer.title, answer.code);
      const copied = !!closest && closest.percent >= ConstantExtension.SIMILAR_CODE_PERCENT;
      const similar = copied ? `${closest.percent}% the same as ${closest.name}'s code` : "Different from everyone else's code";
      return { answer, copied, checked: !!closest, similar: closest ? similar : 'Too little code to compare with others' };
    }),
  );

  protected compare(title: string): void {
    this.comparing.update((open) => (open === title ? null : title));
  }
}
