/**
 * The poller's own memory watch.
 *
 * Why (2026-11-27): linode-2's poller died of "JavaScript heap out of memory" every day or two (11-17, 11-18, 11-24,
 * 11-25), and a crash takes the alerts being sent with it (107 on 11-18). Looked at live through Node's inspector,
 * the heap does not leak in ordinary running (about 80 MB after 29 h, and 6 MB of what 7.5 minutes allocated was
 * still alive, all of it connections in use). It is pushed up in bursts, and on that host the ceiling was 259 MB:
 * Node sizes its heap from the cgroup limit, and the unit still carried the 500 MB cap from the days it shared the
 * host with the database. linode-3 does the same work with no cap: a 529 MB ceiling, and it never crashed.
 *
 * The cap is lifted on the host (docs/architecture.md). This is the second line: when the heap stays near its limit
 * the poller stops the way an update stops it (the alerts in flight go out first, systemd starts a fresh process two
 * seconds later) instead of crawling through garbage collections for minutes and then aborting.
 */
import { getHeapStatistics } from "node:v8";

/** Past this share of the heap limit, for HEAP_RESTART_CHECKS readings in a row, the process restarts itself. */
export const HEAP_RESTART_SHARE = 0.85;
/** The poller takes a reading each ten seconds: three in a row is 20–30 s, long enough for a collection to have run. */
export const HEAP_RESTART_CHECKS = 3;

export interface HeapReading {
  usedMb: number;
  limitMb: number;
}

export function readHeap(): HeapReading {
  const h = getHeapStatistics();
  return { usedMb: Math.round(h.used_heap_size / 1048576), limitMb: Math.round(h.heap_size_limit / 1048576) };
}

export class HeapGuard {
  private over = 0;
  constructor(private readonly share = HEAP_RESTART_SHARE, private readonly checks = HEAP_RESTART_CHECKS) {}

  /** One reading. True once the heap has been past the share for `checks` readings in a row; a reading below it starts the count over. */
  check(r: HeapReading): boolean {
    if (!(r.limitMb > 0) || r.usedMb < r.limitMb * this.share) {
      this.over = 0;
      return false;
    }
    return ++this.over >= this.checks;
  }
}
