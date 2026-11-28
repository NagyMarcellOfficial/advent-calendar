// Win sequence: winning song → 3-2-1 countdown (synced to the song start)
// → "You did it" message pulsing on the beat + confetti.
import { store, winningSongUrl } from "./store.js";
import { playTrack, stopTrack, getLoadedId } from "./audio.js";
import { onFrame } from "./waveform.js";
import { launchConfetti } from "./confetti.js";
import { pauseSnow, resumeSnow } from "./snow.js";

const WIN_SONG_KEY = "win";
const COUNTDOWN_STEP_MS = 1333; // 3 → 2 → 1 spread over 4 seconds (keep in sync with .countdown in CSS)
const PULSE_STRENGTH = 0.1;     // max extra scale of the title on a beat (10%)

const winOverlay = document.getElementById("winOverlay");
const countdownEl = document.getElementById("countdown");
const winCard = document.getElementById("winCard");
const winTitle = document.getElementById("winTitle");

let countdownTimer = null;
let winShown = false;
let celebrationToken = 0;

// ---------- Winning song preload ----------
// The winning song is large, so it's downloaded in the background after the
// page loads and played from memory, making the win start instantly.
let winSongBlobUrl = null;

export function preloadWinningSong() {
  if (!store.config.winningSong) return;
  fetch(winningSongUrl())
    .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(res.status))))
    .then((blob) => {
      winSongBlobUrl = URL.createObjectURL(blob);
    })
    .catch((e) => console.warn("Winning song preload failed, will stream instead:", e));
}

function playWinningSong() {
  if (!store.config.winningSong) return Promise.resolve();
  return playTrack(winSongBlobUrl || winningSongUrl(), WIN_SONG_KEY);
}

// ---------- Sequence ----------
export function celebrate() {
  clearInterval(countdownTimer);
  countdownEl.hidden = true;
  winShown = false;
  winCard.hidden = true;
  winOverlay.hidden = false;
  pauseSnow();

  const token = ++celebrationToken;
  playWinningSong().then(() => {
    // Skip if the win was closed/reset or restarted while the song was loading.
    if (token === celebrationToken && !winOverlay.hidden) startCountdown();
  });
}

function startCountdown() {
  let n = 3;
  const showNumber = () => {
    countdownEl.textContent = n;
    countdownEl.hidden = false;
    // Restart the pop animation for every number.
    countdownEl.style.animation = "none";
    void countdownEl.offsetWidth;
    countdownEl.style.animation = "";
  };
  showNumber();

  countdownTimer = setInterval(() => {
    n -= 1;
    if (n > 0) {
      showNumber();
      return;
    }
    clearInterval(countdownTimer);
    countdownTimer = null;
    countdownEl.hidden = true;
    winCard.hidden = false;
    winShown = true;
    launchConfetti();
  }, COUNTDOWN_STEP_MS);
}

export function hideWin() {
  celebrationToken++;
  clearInterval(countdownTimer);
  countdownTimer = null;
  countdownEl.hidden = true;
  winOverlay.hidden = true;
  winShown = false;
  stopTrack(WIN_SONG_KEY);
  winTitle.style.setProperty("--pulse", "1");
  resumeSnow();
}

// ---------- Beat pulse ----------
// Compare the current bass energy with its running average and kick the
// title's scale on sudden rises, then let it ease back.
let bassAvg = 0;
let pulse = 0;

function updatePulse(active, freqData) {
  if (!winShown || !active || getLoadedId() !== WIN_SONG_KEY) {
    if (pulse !== 0) {
      pulse = 0;
      winTitle.style.setProperty("--pulse", "1");
    }
    return;
  }
  let bass = 0;
  for (let b = 1; b <= 4; b++) bass += freqData[b];
  bass /= 4 * 255;
  bassAvg = bassAvg * 0.94 + bass * 0.06;
  const onset = bass - bassAvg * 1.04;
  if (onset > 0) pulse = Math.max(pulse, Math.min(1, onset * 7));
  pulse *= 0.88;
  winTitle.style.setProperty("--pulse", (1 + pulse * PULSE_STRENGTH).toFixed(4));
}

export function initWin() {
  winOverlay.addEventListener("click", () => {
    if (winShown) hideWin(); // ignore clicks during the countdown
  });
  onFrame(updatePulse);

  // Give the covers a head start, then fetch the winning song quietly.
  const schedule = () => setTimeout(preloadWinningSong, 1500);
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
}
