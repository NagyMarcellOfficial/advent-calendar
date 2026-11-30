// Date logic: the (possibly mocked) current date, which special check date is
// active, how many slots are unlocked, and the daily 2 AM highlight reset.
import { store, CHECKPOINTS } from "./store.js";

const HIGHLIGHT_RESET_HOUR = 2;
const NOVEMBER = 10; // JS months are 0-based
const DECEMBER = 11;

// Dates the dev panel can mock: Nov 29 → Dec 22.
export const MOCKABLE_DATES = [
  { month: NOVEMBER, day: 29 },
  { month: NOVEMBER, day: 30 },
  ...Array.from({ length: 22 }, (_, i) => ({ month: DECEMBER, day: i + 1 })),
];

// "Today" — or the mocked date from the dev panel.
export function today() {
  const now = new Date();
  const { mock } = store.state;
  if (mock.enabled) return new Date(now.getFullYear(), Number(mock.month), Number(mock.day));
  return now;
}

// The latest special date that has started (in December), or null.
export function activeCheckpoint() {
  const d = today();
  if (d.getMonth() !== DECEMBER) return null;
  let active = null;
  CHECKPOINTS.forEach((cp) => {
    if (d.getDate() >= cp.day) active = cp;
  });
  return active;
}

// How many slots are unlocked (slots 1..n), changing at local midnight:
// Nov 29 → 1, Nov 30 → 2, Dec 1 → 3 … Dec 21 → 23, and Dec 22 → all 25
// (the last two unlock together). January counts as after the season.
export function unlockedCount() {
  const d = today();
  const month = d.getMonth();
  const day = d.getDate();
  if (month === NOVEMBER) return Math.max(0, day - 28);
  if (month === DECEMBER) return day >= 22 ? 25 : Math.min(25, day + 2);
  if (month === 0) return 25;
  return 0;
}

// Timestamp of the most recent 2:00 AM (local, real time — never mocked).
// Highlights made before it have expired.
export function lastResetBoundary(now = new Date()) {
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate(), HIGHLIGHT_RESET_HOUR);
  if (now < b) b.setDate(b.getDate() - 1);
  return b.getTime();
}
