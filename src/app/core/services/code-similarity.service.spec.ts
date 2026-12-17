import { TestBed } from '@angular/core/testing';
import { ConstantExtension } from '../constants/constant-extension';
import { CANDIDATES } from '../data/mock-candidates';
import { CODING_LIBRARY } from '../data/mock-coding';
import { CodeSimilarityService } from './code-similarity.service';

describe('CodeSimilarityService', () => {
  it('finds a copy, but does not accuse the sample candidates', () => {
    const service = TestBed.inject(CodeSimilarityService);
    const { solution } = CODING_LIBRARY[0];
    expect(service.percent(solution, `// mine\n${solution.replace(/ {2}/g, '\t')}`)).toBe(100);
    const copied = CANDIDATES.flatMap((person) =>
      (person.coding?.answers ?? []).map((answer) => ({ person: person.name, title: answer.title, closest: service.closest(person.jobId, person.id, answer.title, answer.code) })),
    ).filter(({ closest }) => closest && closest.percent >= ConstantExtension.SIMILAR_CODE_PERCENT);
    expect(copied).toEqual([]);
  });
});
