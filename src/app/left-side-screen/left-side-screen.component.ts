import { Component, OnInit, OnDestroy } from '@angular/core';
import { COUNTER } from '../utilities/const/main';
import { EmphasizedQueuesService } from '../services/emphasized-queues.service';
import { QueueCall, WebSocketService } from '../services/websocket.service';
import { TellerService } from '../services/teller.service';
import { ProcessingService } from '../services/processing.service';
import { TextToSpeechService } from '../services/tts.service';
import { VideoSoundService } from '../services/video-sound.service';
import {
  EMPTY,
  Subscription,
  catchError,
  debounceTime,
  merge,
  switchMap,
} from 'rxjs';

@Component({
  selector: 'app-left-side-screen',
  templateUrl: './left-side-screen.component.html',
  styleUrls: ['./left-side-screen.component.scss'],
})
export class LeftSideScreenComponent implements OnInit, OnDestroy {
  constructor(
    public emphasizedQueuesService: EmphasizedQueuesService,
    private webSocketService: WebSocketService,
    private tellerService: TellerService,
    public processingService: ProcessingService,
    private textToSpeechService: TextToSpeechService,
    private videoSoundService: VideoSoundService
  ) {}

  counter = COUNTER;
  processes: any;

  speechRate: number = 0.7;
  speakTextInProgress = false;

  private readonly announcements: QueueCall[] = [];
  private speechPending = false;

  private subs = new Subscription();

  isEmphasized(index: number): boolean {
    const process = this.processes?.[index];
    const emphasizedQueue = this.processingService.emphasizedQueues?.[0];
    const isOverlay = this.processingService.showEmphasisOverlay;

    return !!(
      process &&
      emphasizedQueue &&
      String(process.tellerNum) === String(emphasizedQueue.tellerNum) &&
      isOverlay
    );
  }

  private greetingTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.greetingTimer = setTimeout(() => this.greetings(), 3000);

    this.tellerService.getTellersByType('').subscribe((tellers) => {
      this.processes = tellers;
    });

    this.bindTtsLifecycleToUi();
    this.setupWebSocket();
  }

  ngOnDestroy(): void {
    clearTimeout(this.greetingTimer);
    this.subs.unsubscribe();
    this.announcements.length = 0;
  }

  greetings() {
    if (this.speechPending) return;
    this.speechPending = true;
    this.textToSpeechService.speak(
      'Welcome to Business Permit Licensing Office!',
      1
    );
  }

  private bindTtsLifecycleToUi(): void {
    this.subs.add(
      this.textToSpeechService.onStart$.subscribe(() => {
        this.speakTextInProgress = true;
        this.processingService.showEmphasisOverlay = true;
        this.videoSoundService.pauseVideo();
      })
    );

    this.subs.add(
      merge(this.textToSpeechService.onEnd$, this.textToSpeechService.onError$)
        .subscribe(() => {
          this.speechPending = false;
          this.speakTextInProgress = false;
          this.processingService.showEmphasisOverlay = false;
          this.videoSoundService.playVideo();
          this.announceNext();
        })
    );
  }

  private setupWebSocket(): void {
    // queueUpdate + userCapacityUpdate bursts -> one teller refetch
    this.subs.add(
      merge(
        this.webSocketService.onQueueUpdate(),
        this.webSocketService.userCapacityUpdate()
      )
        .pipe(
          debounceTime(300),
          switchMap(() =>
            // a failed round must not kill the stream
            this.tellerService.getTellersByType('').pipe(catchError(() => EMPTY))
          )
        )
        .subscribe((tellers) => {
          this.processes = tellers;
        })
    );

    this.subs.add(
      this.webSocketService.ttsUpdate().subscribe((call) => {
        if (!call?.queueNum || !call.windowNum) return;
        this.announcements.push(call);
        this.announceNext();
      })
    );
  }

  private announceNext(): void {
    if (this.speechPending) return;
    const call = this.announcements.shift();
    if (!call) return;

    const { queueNum, windowNum, type, priority } = call;
    this.speechPending = true;
    this.processingService.emphasizedQueues = [
      { tellerNum: windowNum, queue: { queueNum, type, priority } },
    ];
    this.textToSpeechService.speak(
      `${type} ${queueNum}, counter ${windowNum}.`,
      this.speechRate
    );
  }
}
