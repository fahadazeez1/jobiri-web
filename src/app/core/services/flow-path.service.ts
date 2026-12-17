import { Injectable } from '@angular/core';
import { FlowStep } from '../models/flow-step.model';
import { DEFAULT_NEXT, NextStepRule, REVIEW } from '../models/next-step-rule.model';

const MS_PER_UNIT: Record<NextStepRule['unit'], number> = { minutes: 60_000, hours: 3_600_000, days: 86_400_000 };

/** Follows the "where next" and "when" choices HR made for each step. */
@Injectable({ providedIn: 'root' })
export class FlowPathService {
  rule(step: FlowStep): NextStepRule {
    return step.next ?? DEFAULT_NEXT;
  }

  /** The step after this one, or null when HR reviews next. A choice that no longer points forward is ignored. */
  nextStep(steps: FlowStep[], step: FlowStep): FlowStep | null {
    const later = steps.slice(steps.findIndex((item) => item.id === step.id) + 1);
    const { goTo } = this.rule(step);
    return goTo === REVIEW ? null : (later.find((item) => item.id === goTo) ?? later[0] ?? null);
  }

  /** The steps people really go through. Anything HR jumps over is left out. */
  path(steps: FlowStep[]): FlowStep[] {
    const path: FlowStep[] = [];
    for (let step: FlowStep | null = steps[0] ?? null; step; step = this.nextStep(steps, step)) {
      path.push(step);
    }
    return path;
  }

  sendAt(step: FlowStep, from = new Date()): Date {
    const { when, amount, unit, time } = this.rule(step);
    if (when === 'now') {
      return from;
    }
    if (when === 'after') {
      return new Date(from.getTime() + amount * MS_PER_UNIT[unit]);
    }
    const [hours, minutes] = time.split(':').map(Number);
    return new Date(from.getFullYear(), from.getMonth(), from.getDate() + amount, hours, minutes);
  }
}
