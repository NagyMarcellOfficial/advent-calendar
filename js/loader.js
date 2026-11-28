// Loading screen: waits for the calendar images, every cover and every song,
// showing a gold/white progress bar, then reveals the game.
import { store } from "./store.js";
import { allSongUrls, preloadSongs } from "./songs-cache.js";

const loaderEl = document.getElementById("loader");
const fillEl = document.getElementById("loaderFill");
const percentEl = document.getElementById("loaderPercent");
const textEl = document.getElementById("loaderText");
const statusEl = document.getElementById("loaderStatus");

function setStatus(message) {
  statusEl.textContent = message;
}

function setProgress(fraction) {
  const pct = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
  fillEl.style.width = `${pct}%`;
  percentEl.textContent = `${pct}%`;
}

export function showLoadError(message) {
  textEl.textContent = message;
  percentEl.textContent = "";
  statusEl.textContent = "";
}

// Resolves when the image has loaded (or failed — a broken image shouldn't
// block the game forever).
function waitForImage(img) {
  if (img.complete) return Promise.resolve();
  return new Promise((resolve) => {
    img.addEventListener("load", resolve, { once: true });
    img.addEventListener("error", resolve, { once: true });
  });
}

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return waitForImage(img);
}

// Call after the grid is built (so the cover <img>s exist).
export async function loadEverything() {
  const folder = store.config.imagesFolder;
  const imageJobs = [
    loadImage(folder + "background4.jpg"),
    loadImage(folder + "calendar2.jpg"),
    ...[...document.querySelectorAll(".card img")].map(waitForImage),
  ];
  const songTotal = allSongUrls().length;
  const total = imageJobs.length + songTotal;

  let imagesDone = 0;
  let songsDone = 0;      // fractional, for the bar
  let songsFinished = 0;  // whole songs, for the message

  // Images and songs download in parallel; the message follows whichever
  // phase is still unfinished, images first.
  const update = () => {
    setProgress((imagesDone + songsDone) / total);
    if (imagesDone < imageJobs.length) {
      setStatus(`Downloading images… ${imagesDone}/${imageJobs.length}`);
    } else if (songsFinished < songTotal) {
      setStatus(`Downloading songs… ${songsFinished}/${songTotal}`);
    }
  };
  update();

  await Promise.all([
    ...imageJobs.map((p) => p.then(() => {
      imagesDone += 1;
      update();
    })),
    preloadSongs((loaded, finished) => {
      songsDone = loaded;
      songsFinished = finished;
      update();
    }),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]);

  setStatus("Creating calendar…");
  setProgress(1);
  await new Promise((r) => setTimeout(r, 700)); // let the full bar + last message register
  finishLoading();
}

function finishLoading() {
  document.body.classList.remove("is-loading");
  loaderEl.classList.add("is-done");
  setTimeout(() => {
    loaderEl.hidden = true;
  }, 700);
}
