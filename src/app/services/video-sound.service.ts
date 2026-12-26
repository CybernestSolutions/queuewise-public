import { Injectable, OnDestroy } from '@angular/core';
import { VideoWatchdog } from './video-watchdog';

@Injectable({
  providedIn: 'root',
})
export class VideoSoundService implements OnDestroy {
  static readonly TICK_MS = 5000;
  static readonly MUTE_KEY = 'tv.videoMuted';

  private videoElement: HTMLVideoElement | null = null;
  private timer?: ReturnType<typeof setInterval>;
  readonly watchdog = new VideoWatchdog();
  /** Mutes the video element only. Queue-call speech is speechSynthesis and is never touched. Saved across restarts. */
  muted = localStorage.getItem(VideoSoundService.MUTE_KEY) === '1';

  setVideoElement(video: HTMLVideoElement): void {
    this.videoElement = video;
    video.muted = this.muted;
    clearInterval(this.timer);
    this.timer = setInterval(
      () => this.videoElement && this.watchdog.tick(this.videoElement, Date.now()),
      VideoSoundService.TICK_MS
    );
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  /** Pause for an announcement; the watchdog treats it as intentional (bounded by holdMaxMs). */
  pauseVideo(): void {
    this.watchdog.hold(Date.now());
    this.videoElement?.pause();
  }

  playVideo(): void {
    this.watchdog.release();
    this.videoElement?.play().catch(() => {});
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    localStorage.setItem(VideoSoundService.MUTE_KEY, muted ? '1' : '0');
    if (this.videoElement) this.videoElement.muted = muted;
  }

  setVolume(volume: number): void {
    if (this.videoElement) {
      this.videoElement.volume = volume;
    }
  }
}
