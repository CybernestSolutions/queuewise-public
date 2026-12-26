import { VideoSoundService } from './video-sound.service';

describe('VideoSoundService mute', () => {
  const KEY = VideoSoundService.MUTE_KEY;
  afterEach(() => localStorage.removeItem(KEY));

  it('defaults to sound on (the TV plays video audio at its set volume)', () => {
    localStorage.removeItem(KEY);
    const v: any = { muted: true };
    const s = new VideoSoundService();
    s.setVideoElement(v);
    expect(s.muted).toBeFalse();
    expect(v.muted).toBeFalse();
    s.ngOnDestroy();
  });

  it('setMuted mutes only the video element and saves the choice', () => {
    const v: any = { muted: false, pause: jasmine.createSpy('pause'), volume: 0.25 };
    const s = new VideoSoundService();
    s.setVideoElement(v);
    s.setMuted(true);
    expect(v.muted).toBeTrue();
    expect(v.volume).toBe(0.25);
    expect(localStorage.getItem(KEY)).toBe('1');
    s.setMuted(false);
    expect(v.muted).toBeFalse();
    expect(localStorage.getItem(KEY)).toBe('0');
    s.ngOnDestroy();
  });

  it('restores the saved mute on restart and applies it to the new element', () => {
    localStorage.setItem(KEY, '1');
    const v: any = { muted: false };
    const s = new VideoSoundService(); // a fresh instance = app restart
    expect(s.muted).toBeTrue();
    s.setVideoElement(v);
    expect(v.muted).toBeTrue();
    s.ngOnDestroy();
  });
});
