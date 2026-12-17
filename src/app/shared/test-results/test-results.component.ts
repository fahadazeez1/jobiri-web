import { Component, computed, input } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { CodingRun } from '../../core/models/coding-run.model';

/** What each test sent in, what it wanted and what the code returned. */
@Component({
  selector: 'app-test-results',
  imports: [NzIconModule],
  template: `
    <p class="sum" [class.all]="run().passed === run().total" role="status">{{ run().passed }} of {{ run().total }} tests passed</p>
    <ul>
      @for (row of rows(); track row.test.id) {
        <li [class.ok]="row.passed">
          <nz-icon [nzType]="row.passed ? 'check-circle' : 'close-circle'" />
          <div>
            <strong>Test {{ $index + 1 }}@if (row.test.hidden) {<small>Hidden from candidates</small>}</strong>
            @if (row.secret) {
              <p class="muted small">You can't see the values of this test.</p>
            } @else {
              <dl>
                <dt>Input</dt><dd>{{ row.test.input }}</dd>
                <dt>Expected</dt><dd>{{ row.test.expected }}</dd>
                @if (row.error) {
                  <dt>Error</dt><dd class="bad">{{ row.error }}</dd>
                } @else {
                  <dt>Got</dt><dd [class.bad]="!row.passed">{{ row.actual }}</dd>
                }
                @if (row.logs.length) {
                  <dt>Printed</dt><dd>@for (line of row.logs; track $index) {<div>{{ line }}</div>}</dd>
                }
              </dl>
            }
          </div>
        </li>
      }
    </ul>
  `,
  styles: `
    .sum { margin-bottom: 8px; color: var(--reject); font-weight: 600; }
    .sum.all { color: var(--pass); }
    ul { display: grid; gap: 8px; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 10px; padding: 10px 14px; border-radius: 2px; background: var(--reject-soft); }
    li.ok { background: var(--pass-soft); }
    nz-icon { margin-top: 4px; color: var(--reject); }
    .ok nz-icon { color: var(--pass); }
    strong { font-weight: 600; }
    strong small { margin-left: 8px; color: var(--ink-soft); font-weight: 400; }
    dl { display: grid; grid-template-columns: 70px minmax(0, 1fr); gap: 1px 10px; margin: 4px 0 0; }
    dt { color: var(--ink-soft); font-size: 13px; font-weight: 400; }
    dd { margin: 0; font: 13px/1.6 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; white-space: pre-wrap; }
    .bad { color: var(--reject); }
  `,
})
export class TestResults {
  readonly run = input.required<CodingRun>();
  /** Set for candidates, so hidden tests keep their values to themselves. */
  readonly hideSecrets = input(false);

  protected readonly rows = computed(() =>
    this.run().results.map((result) => ({ ...result, secret: this.hideSecrets() && result.test.hidden })),
  );
}
