import { CodingTestCase } from './coding-test-case.model';

export interface TestCaseResult {
  test: CodingTestCase;
  passed: boolean;
  /** What the code returned, as JSON. */
  actual: string;
  error: string | null;
  logs: string[];
}

export interface CodingRun {
  passed: number;
  total: number;
  results: TestCaseResult[];
}
