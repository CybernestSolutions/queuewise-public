import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed, fakeAsync, flushMicrotasks } from '@angular/core/testing';
import { of } from 'rxjs';
import { AppComponent } from './app.component';
import { TextToSpeechService } from './services/tts.service';
import { VideoSoundService } from './services/video-sound.service';
import { WebSocketService } from './services/websocket.service';

describe('TV version label', () => {
  it('renders the version reported by Electron', fakeAsync(() => {
    const browser = window as Window & { qwApp?: { getVersion(): Promise<string> } };
    browser.qwApp = { getVersion: () => Promise.resolve('31.4.7') };
    try {
      TestBed.configureTestingModule({
        declarations: [AppComponent],
        schemas: [NO_ERRORS_SCHEMA],
        providers: [
          { provide: TextToSpeechService, useValue: {} },
          { provide: VideoSoundService, useValue: {} },
          { provide: WebSocketService, useValue: { connectionLost: () => of(false) } },
        ],
      });
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();
      flushMicrotasks();
      fixture.detectChanges();
      const label: HTMLElement = fixture.nativeElement.querySelector('.app-version');
      expect(label.textContent).toBe('v31.4.7');
      document.body.appendChild(fixture.nativeElement);
      const css = getComputedStyle(label);
      expect(css.position).toBe('fixed'); // overlay: takes no layout space
      expect(css.pointerEvents).toBe('none');
      expect(Number(css.opacity)).toBeLessThan(1);
      fixture.nativeElement.remove();
      fixture.destroy();
    } finally {
      delete browser.qwApp;
    }
  }));
});
