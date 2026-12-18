import { InterviewEvent } from '../models/interview-event.model';
import { WindowCheckService } from './window-check.service';

describe('WindowCheckService', () => {
  const service = new WindowCheckService();
  let events: InterviewEvent[] = [];
  let focused = true;

  beforeEach(() => {
    vi.useFakeTimers();
    events = [];
    focused = true;
    vi.spyOn(document, 'hasFocus').mockImplementation(() => focused);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const setFocus = (on: boolean): void => {
    focused = on;
    window.dispatchEvent(new Event(on ? 'focus' : 'blur'));
  };

  it('reports another window once, even when this page is still visible', () => {
    const watching = service.leaves().subscribe((event) => events.push(event));
    setFocus(false);
    vi.advanceTimersByTime(1500);
    expect(events).toEqual(['left-window']);
    setFocus(true);
    setFocus(false);
    vi.advanceTimersByTime(300);
    setFocus(true);
    vi.advanceTimersByTime(2000);
    expect(events).toEqual(['left-window']);
    watching.unsubscribe();
  });

  it('reports a camera that stops and a virtual camera', () => {
    const track = { label: 'OBS Virtual Camera', readyState: 'live', enabled: true, muted: false };
    const stream = { getVideoTracks: () => [track] } as unknown as MediaStream;
    const watching = service.camera(() => stream).subscribe((event) => events.push(event));
    vi.advanceTimersByTime(2000);
    expect(events).toEqual(['virtual-camera']);
    track.muted = true;
    vi.advanceTimersByTime(4000);
    expect(events).toEqual(['virtual-camera', 'camera-off']);
    watching.unsubscribe();
  });
});
