import { TestBed } from '@angular/core/testing';
import { CodeRunnerService } from '../services/code-runner.service';
import { CANDIDATES } from './mock-candidates';
import { CODING_LIBRARY } from './mock-coding';

/** Runs code here, because the test browser has no worker threads. */
const run = (code: string, name: string, args: unknown[]): string =>
  JSON.stringify((new Function(`"use strict";${code};return ${name};`)() as (...values: unknown[]) => unknown)(...args));

describe('sample coding data', () => {
  let runner: CodeRunnerService;
  beforeEach(() => (runner = TestBed.inject(CodeRunnerService)));

  it('has expected answers that pass their own tests', () => {
    for (const question of CODING_LIBRARY) {
      for (const test of question.tests) {
        const actual = run(question.solution, question.functionName, runner.parseInput(test.input) ?? []);
        expect(runner.matches(actual, test.expected), `${question.title} ${test.input}`).toBe(true);
      }
    }
  });

  it('shows what each sample candidate really scored', () => {
    const answers = CANDIDATES.flatMap((person) => (person.coding?.answers ?? []).map((answer) => ({ person, answer })));
    expect(answers.length).toBeGreaterThan(10);
    for (const { person, answer } of answers) {
      const name = CODING_LIBRARY.find((question) => question.title === answer.title)?.functionName ?? '';
      for (const { test, actual, passed } of answer.run.results) {
        const real = run(answer.code, name, runner.parseInput(test.input) ?? []);
        expect(runner.matches(real, actual), `${person.name}: ${answer.code} ${test.input} gave ${real}`).toBe(true);
        expect(runner.matches(real, test.expected)).toBe(passed);
      }
    }
  });
});
