import { FlowStep } from '../models/flow-step.model';
import { DEFAULT_NEXT, NextStepRule, REVIEW } from '../models/next-step-rule.model';
import { FlowPathService } from './flow-path.service';

const step = (id: string, next?: Partial<NextStepRule>): FlowStep => ({
  id, type: 'assessment', name: id, description: '', passMark: 7, next: next && { ...DEFAULT_NEXT, ...next },
});
const ids = (steps: FlowStep[]): string => new FlowPathService().path(steps).map((item) => item.id).join('');

describe('FlowPathService', () => {
  it('follows the order, a jump, a stop, and ignores a choice that points backwards', () => {
    expect(ids([step('a'), step('b'), step('c')])).toBe('abc');
    expect(ids([step('a', { goTo: 'c' }), step('b'), step('c')])).toBe('ac');
    expect(ids([step('a'), step('b', { goTo: REVIEW }), step('c')])).toBe('ab');
    expect(ids([step('a'), step('b', { goTo: 'a' }), step('c')])).toBe('abc');
    expect(ids([])).toBe('');
  });

  it('works out when the link goes out', () => {
    const service = new FlowPathService();
    const from = new Date(2026, 11, 31, 18, 30);
    expect(service.sendAt(step('a'), from)).toEqual(from);
    expect(service.sendAt(step('a', { when: 'after', amount: 2, unit: 'hours' }), from)).toEqual(new Date(2026, 11, 31, 20, 30));
    expect(service.sendAt(step('a', { when: 'at', amount: 1, time: '09:15' }), from)).toEqual(new Date(2027, 0, 1, 9, 15));
  });
});
