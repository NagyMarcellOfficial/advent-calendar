// Date logic: which special date is active, and the daily 2 AM highlight reset.
import { store, CHECKPOINTS } from "./store.js";

const HIGHLIGHT_RESET_HOUR = 2;

// "Today" — or the mocked December date from the dev panel.
export function today() {
  const now = new Date();
  const { mock } = store.state;
  if (mock.enabled) return new Date(now.getFullYear(), 11, Number(mock.day));
  return now;
}

// The latest special date that has started (in December), or null.
export function activeCheckpoint() {
  const d = today();
  if (d.getMonth() !== 11) return null;
  let active = null;
  CHECKPOINTS.forEach((cp) => {
    if (d.getDate() >= cp.day) active = cp;
  });
  return active;
}

// Timestamp of the most recent 2:00 AM (local, real time — never mocked).
// Highlights made before it have expired.
export function lastResetBoundary(now = new Date()) {
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate(), HIGHLIGHT_RESET_HOUR);
  if (now < b) b.setDate(b.getDate() - 1);
  return b.getTime();
}
