import { InterviewEvent } from '../models/interview-event.model';

/** Where someone looks, in degrees. Side is positive to their left, and down is positive below the camera. */
export interface Gaze {
  side: number;
  down: number;
}

/** The head and the eyes add up, so a turned head with eyes still on the screen is fine. */
const EYES_SIDE_DEGREES = 35;
const EYES_DOWN_DEGREES = 25;
const MAX_SIDE = 28;
const MAX_DOWN = 24;
/** The first checks show where this person's screen is, because the camera is often above or beside it. */
const CHECKS_TO_LEARN = 8;
const MAX_LEARNED = 15;
const LONG_LOOK_CHECKS = 8;
const GLANCE_CHECKS = 2;
const GLANCES_NEEDED = 6;
const GLANCE_WINDOW_CHECKS = 120;

const middle = (values: number[]): number => [...values].sort((first, second) => first - second)[Math.floor(values.length / 2)];
const limit = (value: number): number => Math.min(MAX_LEARNED, Math.max(-MAX_LEARNED, value));

/** Reads the head position from MediaPipe's 4x4 matrix, and the eyes from its face shapes. */
export function toGaze(matrix: number[], shapes: ReadonlyMap<string, number>): Gaze {
  const shape = (name: string): number => shapes.get(name) ?? 0;
  const [x, y, z] = matrix.slice(8, 11);
  const degrees = 180 / Math.PI;
  const eyesSide = (shape('eyeLookOutLeft') + shape('eyeLookInRight') - shape('eyeLookInLeft') - shape('eyeLookOutRight')) / 2;
  const eyesDown = (shape('eyeLookDownLeft') + shape('eyeLookDownRight') - shape('eyeLookUpLeft') - shape('eyeLookUpRight')) / 2;
  return {
    side: Math.atan2(x, z) * degrees + eyesSide * EYES_SIDE_DEGREES,
    down: Math.atan2(-y, Math.hypot(x, z)) * degrees + eyesDown * EYES_DOWN_DEGREES,
  };
}

/** Decides when looking away is worth a flag. Give it one gaze every half second, or null when no face is seen. */
export class GazeWatch {
  private readonly learned: Gaze[] = [];
  private centre: Gaze | null = null;
  private check = 0;
  private away = 0;
  private back = 0;
  private reported = false;
  private glances: number[] = [];

  next(gaze: Gaze | null): InterviewEvent | null {
    this.check++;
    if (!gaze) {
      this.lookedBack();
      return null;
    }
    if (!this.centre) {
      this.learn(gaze);
      return null;
    }
    if (Math.abs(gaze.side - this.centre.side) <= MAX_SIDE && gaze.down - this.centre.down <= MAX_DOWN) {
      // One wrong picture in the middle of a long look does not end it.
      return ++this.back >= 2 ? this.lookedBack() : null;
    }
    this.back = 0;
    this.away++;
    if (this.away >= LONG_LOOK_CHECKS && !this.reported) {
      this.reported = true;
      return 'looking-away';
    }
    return null;
  }

  private lookedBack(): InterviewEvent | null {
    const glanced = this.away >= GLANCE_CHECKS && !this.reported;
    this.away = 0;
    this.reported = false;
    if (!glanced) {
      return null;
    }
    this.glances = [...this.glances.filter((at) => this.check - at < GLANCE_WINDOW_CHECKS), this.check];
    if (this.glances.length < GLANCES_NEEDED) {
      return null;
    }
    this.glances = [];
    return 'many-glances';
  }

  private learn(gaze: Gaze): void {
    this.learned.push(gaze);
    if (this.learned.length >= CHECKS_TO_LEARN) {
      this.centre = { side: limit(middle(this.learned.map(({ side }) => side))), down: limit(middle(this.learned.map(({ down }) => down))) };
    }
  }
}
