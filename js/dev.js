// Hidden dev settings panel (5 quick clicks on the background).
import { store, saveState, freshState } from "./store.js";
import { activeCheckpoint, unlockedCount, MOCKABLE_DATES } from "./dates.js";
import { placeCards, renderHighlights, renderUnlocks } from "./grid.js";
import { runCheck, updateReveal } from "./reveal.js";
import { celebrate, hideWin } from "./win.js";
import { stopAudio } from "./audio.js";

const DEV_CLICKS_NEEDED = 5;
const DEV_CLICK_GAP_MS = 450;

const $ = (id) => document.getElementById(id);
const devPanel = $("devPanel");
const devMock = $("devMock");
const devMockDay = $("devMockDay");
const devStatus = $("devStatus");
const devReset = $("devReset");
const devConfirm = $("devConfirm");

const MONTH_NAMES = { 10: "November", 11: "December" };
const dateValue = (d) => `${d.month}-${d.day}`;

function fillDateOptions() {
  devMockDay.innerHTML = "";
  MOCKABLE_DATES.forEach((d) => {
    const opt = document.createElement("option");
    opt.value = dateValue(d);
    opt.textContent = `${MONTH_NAMES[d.month]} ${d.day}`;
    devMockDay.appendChild(opt);
  });
}

function openDevPanel() {
  const { mock } = store.state;
  devMock.checked = mock.enabled;
  devMockDay.value = dateValue(mock);
  if (devMockDay.selectedIndex < 0) devMockDay.selectedIndex = 0;
  devMockDay.disabled = !mock.enabled;
  devConfirm.hidden = true;
  devReset.hidden = false;
  updateDevStatus();
  devPanel.hidden = false;
}

function updateDevStatus() {
  const { state } = store;
  const unlocked = `Unlocked: ${unlockedCount()}/25`;
  const cp = activeCheckpoint();
  if (!cp) {
    devStatus.textContent = `${unlocked} · no check active (Test reveal checks all 25)`;
    return;
  }
  const solved = state.solved[cp.day] ? " · solved" : "";
  devStatus.textContent =
    `${unlocked} · Check: Dec ${cp.day} → first ${cp.count} · ${state.checks[cp.day]} left${solved}`;
}

function refresh() {
  saveState();
  updateReveal();
  renderUnlocks();
}

export function initDev() {
  // Open on 5 quick clicks anywhere on the background.
  let clicks = [];
  document.addEventListener("click", (e) => {
    if (e.target.closest(".calendar-frame, .reveal-area, .dev-panel, .win-overlay")) {
      clicks = [];
      return;
    }
    const now = performance.now();
    if (clicks.length && now - clicks[clicks.length - 1] > DEV_CLICK_GAP_MS) clicks = [];
    clicks.push(now);
    if (clicks.length >= DEV_CLICKS_NEEDED) {
      clicks = [];
      openDevPanel();
    }
  });

  document.addEventListener("gamestatechange", updateDevStatus);

  $("devClose").addEventListener("click", () => {
    devPanel.hidden = true;
  });

  devMock.addEventListener("change", () => {
    store.state.mock.enabled = devMock.checked;
    devMockDay.disabled = !devMock.checked;
    refresh();
  });

  fillDateOptions();
  devMockDay.addEventListener("change", () => {
    const [month, day] = devMockDay.value.split("-").map(Number);
    store.state.mock.month = month;
    store.state.mock.day = day;
    refresh();
  });

  // Check without using up a check.
  $("devTestReveal").addEventListener("click", () => {
    const cp = activeCheckpoint();
    const count = cp ? cp.count : 25;
    const allCorrect = runCheck(count);
    saveState();
    if (allCorrect && count === 25) celebrate();
  });

  // Clears highlights and gives every special date its full checks back.
  $("devClearHighlights").addEventListener("click", () => {
    const { state } = store;
    const fresh = freshState(state.mock);
    state.highlights = {};
    state.checks = fresh.checks;
    state.solved = fresh.solved;
    renderHighlights();
    refresh();
  });

  // Put every song into its correct slot, show the all-green check, then celebrate.
  $("devTestWin").addEventListener("click", () => {
    const { state, config } = store;
    state.order = config.cells.map((c) => c.id).sort((a, b) => a - b);
    placeCards();
    runCheck(state.order.length);
    saveState();
    celebrate();
  });

  devReset.addEventListener("click", () => {
    devReset.hidden = true;
    devConfirm.hidden = false;
  });

  $("devResetNo").addEventListener("click", () => {
    devConfirm.hidden = true;
    devReset.hidden = false;
  });

  $("devResetYes").addEventListener("click", () => {
    stopAudio();
    hideWin();
    store.state = freshState(store.state.mock);
    placeCards();
    renderHighlights();
    refresh();
    devConfirm.hidden = true;
    devReset.hidden = false;
  });
}
