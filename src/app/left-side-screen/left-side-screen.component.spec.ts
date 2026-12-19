import { fakeAsync, tick } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { LeftSideScreenComponent } from './left-side-screen.component';

describe('LeftSideScreenComponent', () => {
  let queueUpdate$: Subject<unknown>;
  let capacity$: Subject<unknown>;
  let tts$: Subject<unknown>;
  let ttsSvc: any;
  let teller: { getTellersByType: jasmine.Spy };
  let processing: any;
  let cmp: LeftSideScreenComponent;

  beforeEach(() => {
    queueUpdate$ = new Subject();
    capacity$ = new Subject();
    tts$ = new Subject();
    teller = {
      getTellersByType: jasmine
        .createSpy('getTellersByType')
        .and.callFake(() => of([])),
    };
    processing = {
      emphasizedQueues: [],
      showEmphasisOverlay: false,
    };
    ttsSvc = {
      onStart$: new Subject<void>(),
      onEnd$: new Subject<void>(),
      onError$: new Subject<void>(),
      speak: jasmine.createSpy('speak'),
    };
    cmp = new LeftSideScreenComponent(
      {} as any,
      {
        onQueueUpdate: () => queueUpdate$,
        userCapacityUpdate: () => capacity$,
        ttsUpdate: () => tts$,
      } as any,
      teller as any,
      processing,
      ttsSvc,
      { pauseVideo() {}, playVideo() {} } as any
    );
  });

  it('loads tellers once on init', fakeAsync(() => {
    cmp.ngOnInit();
    expect(teller.getTellersByType).toHaveBeenCalledTimes(1);
    cmp.ngOnDestroy();
  }));

  it('coalesces mixed queueUpdate/userCapacityUpdate bursts into one refetch', fakeAsync(() => {
    cmp.ngOnInit();
    teller.getTellersByType.calls.reset();
    for (let i = 0; i < 5; i++) {
      (i % 2 ? capacity$ : queueUpdate$).next(null);
      tick(50);
    }
    tick(300);
    expect(teller.getTellersByType).toHaveBeenCalledTimes(1);
    cmp.ngOnDestroy();
  }));

  it('refetches twice for events 400ms apart', fakeAsync(() => {
    cmp.ngOnInit();
    teller.getTellersByType.calls.reset();
    queueUpdate$.next(null);
    tick(400);
    queueUpdate$.next(null);
    tick(400);
    expect(teller.getTellersByType).toHaveBeenCalledTimes(2);
    cmp.ngOnDestroy();
  }));

  it('survives an HTTP error and refetches on the next event', fakeAsync(() => {
    cmp.ngOnInit();
    teller.getTellersByType.calls.reset();
    teller.getTellersByType.and.returnValue(
      throwError(() => new Error('down'))
    );
    queueUpdate$.next(null);
    tick(300);
    teller.getTellersByType.and.returnValue(of([{ tellerNum: '1' }]));
    queueUpdate$.next(null);
    tick(300);
    expect(teller.getTellersByType).toHaveBeenCalledTimes(2);
    expect(cmp.processes).toEqual([{ tellerNum: '1' }]);
    cmp.ngOnDestroy();
  }));

  it('makes no calls after destroy and clears the greeting timer', fakeAsync(() => {
    cmp.ngOnInit();
    cmp.ngOnDestroy();
    teller.getTellersByType.calls.reset();
    queueUpdate$.next(null);
    capacity$.next(null);
    tts$.next(null);
    tick(5000); // would fire the 3s greeting if not cleared
    expect(teller.getTellersByType).not.toHaveBeenCalled();
    expect(ttsSvc.speak).not.toHaveBeenCalled();
  }));

  describe('TTS path', () => {
    const call = (n: number) => ({
      queueNum: `NW00${n}`,
      windowNum: String(n),
      type: 'new',
      priority: n === 2,
    });

    it('announces all eight calls in arrival order, even before speech starts', fakeAsync(() => {
      cmp.ngOnInit();
      for (let n = 1; n <= 8; n++) tts$.next(call(n));
      expect(ttsSvc.speak).toHaveBeenCalledTimes(1);

      for (let n = 1; n <= 8; n++) {
        expect(ttsSvc.speak).toHaveBeenCalledTimes(n);
        expect(ttsSvc.speak.calls.mostRecent().args[0]).toBe(`new NW00${n}, counter ${n}.`);
        expect(processing.emphasizedQueues[0].queue.priority).toBe(n === 2);
        ttsSvc.onStart$.next();
        ttsSvc.onEnd$.next();
      }

      expect(ttsSvc.speak).toHaveBeenCalledTimes(8);
      cmp.ngOnDestroy();
    }));

    it('queueUpdate bursts never announce', fakeAsync(() => {
      cmp.ngOnInit();
      queueUpdate$.next(null);
      tick(300);
      expect(ttsSvc.speak).not.toHaveBeenCalled();
      cmp.ngOnDestroy();
    }));

    it('advances after an error and keeps deliberate recall events', fakeAsync(() => {
      cmp.ngOnInit();
      tts$.next(call(1));
      tts$.next(call(1));
      tick(3000); // greeting must not interrupt a call that's pending or speaking
      expect(ttsSvc.speak).toHaveBeenCalledTimes(1);
      ttsSvc.onError$.next();
      expect(ttsSvc.speak).toHaveBeenCalledTimes(2);
      expect(ttsSvc.speak.calls.mostRecent().args[0]).toContain('NW001');
      cmp.ngOnDestroy();
    }));
  });
});
