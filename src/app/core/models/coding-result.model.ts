import { CodingRun } from './coding-run.model';

export interface CodingAnswer {
  title: string;
  prompt: string;
  code: string;
  solution: string;
  marks: number;
  earned: number;
  run: CodingRun;
}

export interface CodingResult {
  score: number;
  minutesTaken: number;
  answers: CodingAnswer[];
}
