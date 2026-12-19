import { fakeAsync, tick } from '@angular/core/testing';
import { Socket } from 'ngx-socket-io';
import { Subject } from 'rxjs';
import { WebSocketService } from './websocket.service';

describe('TV WebSocketService', () => {
  const makeSocket = (connected: boolean) => {
    const events: Record<string, Subject<void>> = {
      connect: new Subject<void>(),
      disconnect: new Subject<void>(),
      queueUpdate: new Subject<void>(),
    };
    const socket = { ioSocket: { connected }, fromEvent: (event: string) => events[event] };
    return { events, service: new WebSocketService(socket as unknown as Socket) };
  };

  it('shows the notice after five seconds when the TV starts offline', fakeAsync(() => {
    const { service, events } = makeSocket(false);
    const states: boolean[] = [];
    const sub = service.connectionLost().subscribe((lost) => states.push(lost));

    tick(4999);
    expect(states).toEqual([]);
    tick(1);
    expect(states).toEqual([true]);

    events['connect'].next();
    expect(states).toEqual([true, false]);
    sub.unsubscribe();
  }));

  it('ignores a brief drop but shows the next sustained outage', fakeAsync(() => {
    const { service, events } = makeSocket(true);
    const states: boolean[] = [];
    const sub = service.connectionLost().subscribe((lost) => states.push(lost));

    events['disconnect'].next();
    tick(4000);
    events['connect'].next();
    tick(1000);
    expect(states).not.toContain(true);

    events['disconnect'].next();
    tick(5000);
    expect(states.at(-1)).toBeTrue();
    sub.unsubscribe();
  }));

  it('refreshes numbers on connect and still handles queue updates', () => {
    const { service, events } = makeSocket(true);
    const refresh = jasmine.createSpy('refresh');
    const sub = service.onQueueUpdate().subscribe(refresh);

    events['disconnect'].next();
    expect(refresh).not.toHaveBeenCalled();
    events['connect'].next();
    events['queueUpdate'].next();
    expect(refresh).toHaveBeenCalledTimes(2);
    sub.unsubscribe();
  });
});
