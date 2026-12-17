import { Injectable } from '@angular/core';
import { ConstantExtension } from '../constants/constant-extension';
import { CodingQuestion } from '../models/coding-question.model';
import { CodingRun, TestCaseResult } from '../models/coding-run.model';
import { CodingTestCase } from '../models/coding-test-case.model';

interface WorkerReply {
  actual: string;
  error: string | null;
  logs: string[];
}

const MAX_LOGS = 20;

/** Runs in a separate thread that cannot touch the page. The usual network and storage calls are turned off. */
const WORKER_SOURCE = `
  const run = self.Function;
  const reply = self.postMessage.bind(self);
  ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'Worker', 'BroadcastChannel']
    .forEach((name) => {
      for (let owner = self; owner; owner = Object.getPrototypeOf(owner)) {
        if (Object.hasOwn(owner, name)) { Object.defineProperty(owner, name, { value: undefined }); }
      }
    });
  const show = (value) => (typeof value === 'string' ? value : JSON.stringify(value) ?? String(value));
  self.onmessage = ({ data }) => {
    const logs = [];
    const log = (...values) => { if (logs.length < ${MAX_LOGS}) { logs.push(values.map(show).join(' ')); } };
    self.console = { log, info: log, warn: log, error: log, debug: log };
    try {
      const solve = run('"use strict";\\n' + data.code + '\\n;return typeof ' + data.name + ' === "function" ? ' + data.name + ' : null;')();
      if (!solve) {
        throw new Error('Keep the function name ' + data.name);
      }
      reply({ actual: JSON.stringify(solve(...data.args)) ?? 'undefined', error: null, logs });
    } catch (error) {
      reply({ actual: '', error: String(error), logs });
    }
  };
`;

/** The prototype's compiler. A real product must run tests on a server, where hidden tests stay hidden. */
@Injectable({ providedIn: 'root' })
export class CodeRunnerService {
  async run(question: CodingQuestion, code: string, includeHidden: boolean): Promise<CodingRun> {
    const tests = question.tests.filter((test) => includeHidden || !test.hidden);
    const results = await Promise.all(tests.map((test) => this.runTest(question.functionName, code, test)));
    return { results, total: results.length, passed: results.filter((result) => result.passed).length };
  }

  /** Reads HR's test values. Returns null when they are not valid JSON. */
  parseInput(input: string): unknown[] | null {
    try {
      const value: unknown = JSON.parse(`[${input}]`);
      return Array.isArray(value) ? value : null;
    } catch {
      return null;
    }
  }

  isValue(text: string): boolean {
    return this.parseInput(text)?.length === 1;
  }

  /** Compares two JSON texts, so spaces and the order of object keys do not matter. */
  matches(actual: string, expected: string): boolean {
    const [first, second] = [this.parseInput(actual), this.parseInput(expected)];
    return first !== null && second !== null && this.same(first, second);
  }

  private async runTest(name: string, code: string, test: CodingTestCase): Promise<TestCaseResult> {
    const args = this.parseInput(test.input);
    const reply = args
      ? await this.execute({ name, code, args })
      : { actual: '', error: 'This test has an invalid input', logs: [] };
    return { test, ...reply, passed: reply.error === null && this.matches(reply.actual, test.expected) };
  }

  /** Stops the thread after the time limit, so an endless loop cannot freeze the page. */
  private execute(task: { name: string; code: string; args: unknown[] }): Promise<WorkerReply> {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
    const worker = new Worker(url);
    return new Promise<WorkerReply>((resolve) => {
      const finish = (reply: WorkerReply): void => {
        clearTimeout(timer);
        worker.terminate();
        URL.revokeObjectURL(url);
        resolve(reply);
      };
      const timer = setTimeout(
        () => finish({ actual: '', error: `Stopped after ${ConstantExtension.CODE_TIME_LIMIT_MS / 1000} seconds. Check for an endless loop`, logs: [] }),
        ConstantExtension.CODE_TIME_LIMIT_MS,
      );
      worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => finish(data);
      worker.onerror = (event) => finish({ actual: '', error: event.message, logs: [] });
      worker.postMessage(task);
    });
  }

  private same(first: unknown, second: unknown): boolean {
    if (typeof first !== 'object' || typeof second !== 'object' || first === null || second === null) {
      return first === second;
    }
    if (Array.isArray(first) !== Array.isArray(second)) {
      return false;
    }
    const left = new Map(Object.entries(first));
    const right = new Map(Object.entries(second));
    return left.size === right.size && [...left].every(([key, value]) => right.has(key) && this.same(value, right.get(key)));
  }
}
