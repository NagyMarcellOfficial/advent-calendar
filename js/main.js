// Entry point: load config + saved state, then start every part of the app.
//
//   store.js     config, saved state, localStorage
//   dates.js     active special date, mock dates, 2 AM reset boundary
//   loader.js    loading screen + progress bar until everything is ready
//   songs-cache.js  downloads all songs once, plays them from cache/memory
//   audio.js     shared player (play/pause/resume/restart), analyser
//   grid.js      5×5 calendar, cards, highlights, drag & drop
//   reveal.js    Reveal button, checks left, highlight expiry
//   waveform.js  sound bars next to the calendar
//   win.js       countdown, winning song, beat pulse
//   confetti.js  confetti burst
//   snow.js      background snowfall
//   dev.js       hidden dev settings panel
import { store, loadConfig, loadState, saveState } from "./store.js";
import { buildGrid } from "./grid.js";
import { initReveal } from "./reveal.js";
import { initWaveform } from "./waveform.js";
import { initWin } from "./win.js";
import { initSnow } from "./snow.js";
import { initDev } from "./dev.js";
import { loadEverything, showLoadError } from "./loader.js";

async function init() {
  initSnow();

  try {
    await loadConfig();
  } catch (e) {
    showLoadError("Could not load config.json. Serve this folder over HTTP (e.g. VS Code Live Server).");
    console.error(e);
    return;
  }

  document.getElementById("appVersion").textContent = store.config.version || "";

  loadState();
  saveState();
  buildGrid();
  initReveal();
  initWaveform();
  initWin();
  initDev();

  // The game is built but hidden behind the loading screen until every
  // image and song is ready.
  await loadEverything();
}

init();
