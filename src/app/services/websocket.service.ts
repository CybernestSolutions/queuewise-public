import { Observable, defer, distinctUntilChanged, map, merge, of, startWith, switchMap, timer } from 'rxjs';

import { Injectable } from '@angular/core';
import { Socket } from 'ngx-socket-io';

export interface QueueCall {
  queueNum: string;
  windowNum: string;
  type: string;
  priority: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class WebSocketService {
  constructor(private socket: Socket) {}

  public onQueueUpdate() {
    // The API broadcasts queueUpdate after MongoDB reconnects. A TV's own
    // reconnect also needs to refresh, even if the API stayed up.
    return merge(this.socket.fromEvent('queueUpdate'), this.socket.fromEvent('connect'));
  }

  public connectionLost(): Observable<boolean> {
    return defer(() => merge(
      this.socket.fromEvent('connect').pipe(map(() => true)),
      this.socket.fromEvent('disconnect').pipe(map(() => false))
    ).pipe(
      startWith(this.socket.ioSocket.connected === true),
      distinctUntilChanged(),
      switchMap((connected) => connected ? of(false) : timer(5000).pipe(map(() => true)))
    ));
  }

  // New method to listen for processingQueue update
  public onProcessingQueueUpdate(): Observable<any> {
    return this.socket.fromEvent('processingQueueUpdate');
  }

  public userCapacityUpdate() {
    return this.socket.fromEvent('userCapacityUpdate');
  }

  public emphasisUpdate(){
    return this.socket.fromEvent('emphasisUpdate');
  }

  public ttsUpdate(){
    return this.socket.fromEvent<QueueCall>('queueTts');
  }
}
