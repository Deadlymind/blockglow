const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// Each fresh HTTP Date header brackets the server clock in a one-second interval.
// Let d be the offset from this tab's monotonic clock. When the header was made,
// date <= time + d < date + 1000 and sent <= time <= received.
// Intersect the intervals. The two tightest bounds straddle a second rollover.
export async function calibrate() {
  let low = -Infinity, high = Infinity, first, last;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    for (let i = 0; i < 12; i++) {
      const sent = performance.now();
      const r = await fetch('./?clock=' + sent + '-' + Math.random(), {
        method: 'HEAD', cache: 'no-store', credentials: 'omit',
        referrerPolicy: 'no-referrer', signal: controller.signal,
      });
      const received = performance.now();
      const date = Date.parse(r.headers.get('Date'));
      if (!r.ok || !Number.isFinite(date) || (last && date < last)) return null;
      first ??= date;
      last = date;
      low = Math.max(low, date - received);
      high = Math.min(high, date + 1000 - sent);
      if (low > high) return null;
      if (i >= 9 && date > first && high - low <= 200) {
        const offset = (low + high) / 2;
        return { now: () => performance.now() + offset, uncertainty: (high - low) / 2 };
      }
      if (i < 11) await wait(Math.max(0, 117 - (received - sent)));
    }
  } finally {
    clearTimeout(timer);
  }
  return null;
}

// One animation step per half second, shared by the preview and lit screens.
export const tickAt = ms => Math.floor(ms / 500);
