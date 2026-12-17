import { CodingTestCase } from './coding-test-case.model';

export interface CodingQuestion {
  id: string;
  title: string;
  prompt: string;
  functionName: string;
  starterCode: string;
  /** The answer HR expects. Candidates never see it. */
  solution: string;
  marks: number;
  tests: CodingTestCase[];
}
