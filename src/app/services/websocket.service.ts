import { Observable } from 'rxjs';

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
    return this.socket.fromEvent('queueUpdate');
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
