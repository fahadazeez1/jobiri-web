import { TestBed } from '@angular/core/testing';
import { RecordingUploadService } from './recording-upload.service';
import { ScreenRecorderService } from './screen-recorder.service';

describe('ScreenRecorderService', () => {
  let track: EventTarget & { stop: ReturnType<typeof vi.fn>; getSettings: () => MediaTrackSettings };
  const recorder = { record: vi.fn(), stop: vi.fn() };
  const setScreen = (getDisplayMedia?: () => Promise<unknown>): void => {
    Object.defineProperty(navigator, 'mediaDevices', { value: { getDisplayMedia }, configurable: true });
  };
  const shares = (displaySurface?: string): void => {
    track = Object.assign(new EventTarget(), { stop: vi.fn(), getSettings: () => ({ displaySurface }) });
    setScreen(async () => ({ getVideoTracks: () => [track], getTracks: () => [track] }));
  };
  let service: ScreenRecorderService;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({ providers: [{ provide: RecordingUploadService, useValue: recorder }] });
    service = TestBed.inject(ScreenRecorderService);
  });

  it('accepts only the whole screen', async () => {
    shares('window');
    expect(await service.share()).toContain('Entire screen');
    expect(track.stop).toHaveBeenCalled();
    expect(service.sharing()).toBeNull();
    shares('monitor');
    expect(await service.share()).toBe('');
    expect(service.sharing()).not.toBeNull();
  });

  it('explains when sharing is not possible or not allowed', async () => {
    setScreen();
    expect(await service.share()).toContain('Chrome or Edge');
    setScreen(() => Promise.reject(new Error('NotAllowedError')));
    expect(await service.share()).toContain('not shared yet');
  });

  it('says when the candidate stops sharing, but not when the interview ends', async () => {
    let stops = 0;
    service.stopped$.subscribe(() => stops++);
    shares('monitor');
    await service.share();
    track.dispatchEvent(new Event('ended'));
    expect(stops).toBe(1);
    expect(service.sharing()).toBeNull();
    shares('monitor');
    await service.share();
    service.start('one');
    expect(recorder.record).toHaveBeenCalledWith('one', 'SCREEN', expect.anything(), expect.anything());
    service.stop();
    expect(stops).toBe(1);
  });
});
