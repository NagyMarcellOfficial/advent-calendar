// Reveal area: checking the order, green/red highlights, checks left per
// special date, and the daily 2 AM highlight expiry.
import { store, saveState } from "./store.js";
import { activeCheckpoint, lastResetBoundary } from "./dates.js";
import { renderHighlights } from "./grid.js";
import { celebrate } from "./win.js";

const revealArea = document.getElementById("revealArea");
const revealText = document.getElementById("revealText");
const revealBtn = document.getElementById("revealBtn");
const revealCounter = document.getElementById("revealCounter");

// Highlight slots 1..count green/red. Returns true if they're all correct.
export function runCheck(count) {
  const { state } = store;
  state.highlights = {};
  state.highlightsSetAt = Date.now();
  let allCorrect = true;
  for (let slot = 1; slot <= count; slot++) {
    const correct = state.order[slot - 1] === slot;
    state.highlights[slot] = correct ? "correct" : "wrong";
    if (!correct) allCorrect = false;
  }
  renderHighlights();
  return allCorrect;
}

export function updateReveal() {
  const { state } = store;
  const cp = activeCheckpoint();
  if (!cp) {
    revealArea.hidden = true;
    return;
  }
  revealArea.hidden = false;

  if (state.solved[cp.day]) {
    revealText.textContent = cp.count === 25
      ? "All 25 songs are in the right place! 🎄"
      : `The first ${cp.count} songs are all in the right place! ✨`;
    revealBtn.hidden = true;
    revealCounter.hidden = true;
    return;
  }

  const left = state.checks[cp.day];
  revealText.textContent = `You can check the first ${cp.count} songs`;
  revealBtn.hidden = false;
  revealBtn.disabled = left <= 0;
  revealCounter.hidden = false;
  revealCounter.textContent = left === 1 ? "1 check left" : `${left} checks left`;
}

// Drop highlights made before the most recent 2:00 AM.
export function expireHighlights() {
  const { state } = store;
  if (!Object.keys(state.highlights).length) return;
  if (state.highlightsSetAt < lastResetBoundary()) {
    state.highlights = {};
    renderHighlights();
    saveState();
  }
}

export function initReveal() {
  revealBtn.addEventListener("click", () => {
    const { state } = store;
    const cp = activeCheckpoint();
    if (!cp || state.checks[cp.day] <= 0 || state.solved[cp.day]) return;

    state.checks[cp.day] -= 1;
    const allCorrect = runCheck(cp.count);
    if (allCorrect) state.solved[cp.day] = true;
    saveState();
    updateReveal();
    if (allCorrect && cp.count === 25) celebrate();
  });

  // Catch 2 AM while the page stays open, and after the laptop wakes from sleep.
  expireHighlights();
  setInterval(expireHighlights, 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) expireHighlights();
  });

  updateReveal();
}
