import { from, toArray } from 'rxjs';
import { InterviewEvent } from '../models/interview-event.model';
import { AttentionCheckService } from './attention-check.service';
import { Gaze, toGaze } from './gaze-watch';

const SCREEN: Gaze = { side: 3, down: 8 };
const SIDE: Gaze = { side: 45, down: 8 };
const DOWN: Gaze = { side: 3, down: 45 };
const times = (count: number, gaze: Gaze | null): (Gaze | null)[] => Array.from({ length: count }, () => gaze);
const service = new AttentionCheckService();

const gazeEvents = (...gazes: (Gaze | null)[][]): InterviewEvent[] => {
  let events: InterviewEvent[] = [];
  service.gazeEvents(from([...times(8, SCREEN), ...gazes.flat()])).pipe(toArray()).subscribe((all) => (events = all));
  return events;
};
const phoneEvents = (seen: number[]): InterviewEvent[] => {
  let events: InterviewEvent[] = [];
  service.phoneEvents(from(seen.map(Boolean))).pipe(toArray()).subscribe((all) => (events = all));
  return events;
};

describe('AttentionCheckService', () => {
  it('ignores looking at the screen and one short look away', () => {
    expect(gazeEvents(times(10, SCREEN), times(5, SIDE), times(10, SCREEN))).toEqual([]);
  });

  it('reports a long look to the side or down once each time', () => {
    expect(gazeEvents(times(20, SIDE), times(4, SCREEN), times(9, DOWN))).toEqual(['looking-away', 'looking-away']);
  });

  it('keeps counting a long look when one picture is wrong', () => {
    expect(gazeEvents(times(5, SIDE), times(1, SCREEN), times(4, SIDE))).toEqual(['looking-away']);
  });

  it('reports eyes that keep going to the side', () => {
    expect(gazeEvents(...Array.from({ length: 6 }, () => [...times(3, SIDE), ...times(6, SCREEN)]))).toEqual(['many-glances']);
  });

  it('forgets quick looks that are far apart', () => {
    expect(gazeEvents(...Array.from({ length: 8 }, () => [...times(3, SIDE), ...times(40, SCREEN)]))).toEqual([]);
  });

  it('reports a phone seen twice, and again only after it was gone', () => {
    expect(phoneEvents([0, 1, 0, 0, 0, 0, 0, 1])).toEqual([]);
    expect(phoneEvents([1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1])).toEqual(['phone-visible', 'phone-visible']);
  });

  it('adds the eyes to the head', () => {
    const straight = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    expect(toGaze(straight, new Map()).side).toBe(0);
    expect(toGaze(straight, new Map([['eyeLookOutLeft', 0.9], ['eyeLookInRight', 0.9]])).side).toBeGreaterThan(28);
    expect(toGaze(straight, new Map([['eyeLookDownLeft', 1], ['eyeLookDownRight', 1]])).down).toBeGreaterThan(24);
  });
});
