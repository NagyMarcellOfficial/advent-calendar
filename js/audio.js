// Single shared audio player: card play/pause/restart with per-song resume
// positions, extra tracks (the winning song), and the Web Audio analyser
// that feeds the waveform.
import { cellById, songUrl } from "./store.js";
import { getSongSrc } from "./songs-cache.js";

export const audio = new Audio();
audio.preload = "none";

let playingId = null;  // card song currently playing (null when paused/stopped)
let loadedId = null;   // whatever is loaded in the audio element (card id or track key)
const positions = {};  // id -> resume position in seconds

let audioCtx = null;
let analyser = null;
let freqData = null;

// ---------- Analyser ----------
function ensureAnalyser() {
  if (analyser) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
    const source = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
  } catch (e) {
    analyser = null; // Visualiser unavailable — audio still plays normally.
    console.warn("Waveform disabled:", e);
  }
}

// True while something is actually playing.
export const isAudible = () => loadedId !== null && !audio.paused;

// Current frequency spectrum (0–255 per bin), or null if unavailable/silent.
export function readFrequencies() {
  if (!analyser || !isAudible()) return null;
  analyser.getByteFrequencyData(freqData);
  return freqData;
}

export const getLoadedId = () => loadedId;

// ---------- Card songs ----------
function setPlaying(id) {
  if (playingId !== null) {
    document.querySelector(`.card[data-id="${playingId}"]`)?.classList.remove("is-playing");
  }
  playingId = id;
  if (id !== null) {
    document.querySelector(`.card[data-id="${id}"]`)?.classList.add("is-playing");
  }
}

export function togglePlay(id) {
  ensureAnalyser();

  if (playingId === id) {
    audio.pause();
    positions[id] = audio.currentTime;
    setPlaying(null);
    return;
  }

  if (loadedId !== null) positions[loadedId] = audio.currentTime;
  audio.pause();

  if (loadedId !== id) {
    audio.src = getSongSrc(songUrl(cellById(id)));
    loadedId = id;
    const resumeAt = positions[id] || 0;
    if (resumeAt > 0) {
      audio.addEventListener("loadedmetadata", () => {
        if (loadedId === id) audio.currentTime = resumeAt;
      }, { once: true });
    }
  }

  setPlaying(id);
  audio.play().catch(() => {
    if (playingId === id) setPlaying(null);
  });
}

export function restartSong(id) {
  positions[id] = 0;
  if (loadedId === id) audio.currentTime = 0;
}

// Stop everything and forget all resume positions (used by reset).
export function stopAudio() {
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  loadedId = null;
  Object.keys(positions).forEach((k) => delete positions[k]);
  setPlaying(null);
}

// ---------- Extra tracks (e.g. the winning song) ----------
// Plays `url` from the start under `key`. Resolves the moment it is actually
// audible — or after a timeout/failure, so callers never get stuck waiting.
export function playTrack(url, key) {
  ensureAnalyser();
  if (loadedId !== null) positions[loadedId] = audio.currentTime;
  audio.pause();
  setPlaying(null);
  audio.src = url;
  loadedId = key;
  positions[key] = 0;

  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      audio.removeEventListener("playing", done);
      resolve();
    };
    const timer = setTimeout(done, 2500);
    audio.addEventListener("playing", done);
    audio.play().catch(done);
  });
}

export function stopTrack(key) {
  if (loadedId !== key) return;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  loadedId = null;
}

audio.addEventListener("ended", () => {
  if (loadedId !== null) positions[loadedId] = 0;
  setPlaying(null);
});
