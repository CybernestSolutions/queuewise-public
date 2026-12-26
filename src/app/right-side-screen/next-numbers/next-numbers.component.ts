import {
  AfterViewChecked,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
} from '@angular/core';
import {
  EMPTY,
  Subject,
  catchError,
  debounceTime,
  merge,
  of,
  switchMap,
  takeUntil,
} from 'rxjs';
import { ProcessingService } from 'src/app/services/processing.service';
import { WebSocketService } from 'src/app/services/websocket.service';
import { TICKET_NUMBER } from 'src/app/utilities/const/right-side-screen';
import { flipPlan } from 'src/app/utilities/flip';

@Component({
  selector: 'app-next-numbers',
  templateUrl: './next-numbers.component.html',
  styleUrls: ['./next-numbers.component.scss'],
})
export class NextNumbersComponent implements OnInit, OnDestroy, AfterViewChecked {
  private destroy$ = new Subject<void>();
  ticketNumberString = TICKET_NUMBER;
  priorityString = 'PRIORITY';
  nextQueues: any[] = [];

  @ViewChildren('row') private rows!: QueryList<ElementRef<HTMLElement>>;
  private tops = new Map<string, number>();
  private keys = '';

  // Same ticket, same DOM row: a refetch must not rebuild rows that did not change.
  trackByQueueNum = (_: number, q: any) => q.queueNum;

  constructor(
    public processingData: ProcessingService,
    private webSocketService: WebSocketService
  ) {}

  ngOnInit() {
    // initial load + one refetch per burst of queueUpdate events
    merge(
      of(null),
      this.webSocketService.onQueueUpdate().pipe(debounceTime(300))
    )
      .pipe(
        switchMap(() =>
          // a failed round must not kill the stream
          this.processingData.getNextQueues().pipe(catchError(() => EMPTY))
        ),
        takeUntil(this.destroy$)
      )
      .subscribe(() => (this.nextQueues = this.processingData.nextQueues));
  }

  // Rows that kept their ticket slide to the new place; a new ticket fades in. transform + opacity only,
  // purely visual: the data is already updated, so nothing waits for it.
  ngAfterViewChecked() {
    const els = this.rows.map((r) => r.nativeElement);
    const keys = els.map((e) => e.dataset['key']).join('|');
    if (keys === this.keys) return;
    this.keys = keys;
    const next = new Map(els.map((e) => [e.dataset['key']!, e.offsetTop]));
    const plan = flipPlan(this.tops, next);
    this.tops = next;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const byKey = new Map(els.map((e) => [e.dataset['key']!, e]));
    plan.moved.forEach(({ key, dy }) =>
      byKey.get(key)!.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: 'none' }],
        { duration: 250, easing: 'ease-out' }
      )
    );
    plan.entered.forEach((key) =>
      byKey.get(key)!.animate(
        [
          { opacity: 0, transform: 'translateY(-12px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 250, easing: 'ease-out' }
      )
    );
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
