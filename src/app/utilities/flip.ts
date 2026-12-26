/**
 * FLIP plan for a keyed list. `prev`/`next` map a row key to its layout top.
 * A row that kept its key but moved starts `dy` px from where it is now and slides in;
 * an unseen key is "entered". Nothing is planned when there was no earlier list (first render).
 */
export function flipPlan(
  prev: ReadonlyMap<string, number>,
  next: ReadonlyMap<string, number>
): { moved: { key: string; dy: number }[]; entered: string[] } {
  const moved: { key: string; dy: number }[] = [];
  const entered: string[] = [];
  if (!prev.size) return { moved, entered };
  next.forEach((top, key) => {
    const before = prev.get(key);
    if (before === undefined) entered.push(key);
    else if (before !== top) moved.push({ key, dy: before - top });
  });
  return { moved, entered };
}
