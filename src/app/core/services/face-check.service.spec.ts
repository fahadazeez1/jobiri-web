import { TestBed } from '@angular/core/testing';
import { from, toArray } from 'rxjs';
import { InterviewEvent } from '../models/interview-event.model';
import { FaceCheckService, differentFaces } from './face-check.service';

const eventsFor = (faces: number[]): InterviewEvent[] => {
  let events: InterviewEvent[] = [];
  TestBed.inject(FaceCheckService).events(from(faces)).pipe(toArray()).subscribe((all) => (events = all));
  return events;
};

describe('FaceCheckService', () => {
  it('ignores one person and quick looks away', () => {
    expect(eventsFor([1, 1, 0, 0, 1, 2, 1, 1])).toEqual([]);
  });

  it('reports a long absence once, and again when it happens again', () => {
    expect(eventsFor([0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0])).toEqual(['no-face', 'no-face']);
  });

  it('reports a second person who is not found every time', () => {
    expect(eventsFor([1, 2, 1, 2, 1, 1, 2, 1])).toEqual(['many-faces']);
  });

  it('counts a face found in two parts of the picture once', () => {
    const faces = [{ x: 540, y: 350, size: 230 }, { x: 548, y: 356, size: 220 }, { x: 910, y: 480, size: 110 }];
    expect(differentFaces(faces).length).toBe(2);
  });

  it('reports a second person', () => {
    expect(eventsFor([1, 1, 2, 2, 3, 1, 1])).toEqual(['many-faces']);
  });
});
