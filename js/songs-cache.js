// Downloads every song once and keeps it in the browser's Cache Storage, so
// later visits load the music from disk instead of the network. Each song is
// then exposed as an in-memory blob URL, so playback starts instantly.
import { store, songUrl, winningSongUrl } from "./store.js";

// Bump the version if you replace an mp3 with a different file of the same
// name — old caches are deleted automatically.
const CACHE_NAME = "luca-songs-v1";
const PARALLEL_DOWNLOADS = 3;

const blobUrls = new Map(); // network url -> blob: url

// The URL to give the audio element: the in-memory copy when ready,
// otherwise the normal network URL (streams as before).
export function getSongSrc(url) {
  return blobUrls.get(url) || url;
}

export function allSongUrls() {
  const { cells, winningSong } = store.config;
  const urls = cells.map(songUrl);
  if (winningSong) urls.push(winningSongUrl());
  return urls;
}

async function openCache() {
  if (!("caches" in window)) return null; // needs https or localhost
  try {
    const names = await caches.keys();
    await Promise.all(
      names.filter((n) => n.startsWith("luca-songs-") && n !== CACHE_NAME).map((n) => caches.delete(n))
    );
    return await caches.open(CACHE_NAME);
  } catch (e) {
    console.warn("Song cache unavailable, songs will be kept in memory only:", e);
    return null;
  }
}

// Read a response body while reporting progress (0..1) as bytes arrive.
async function readWithProgress(res, onFraction) {
  const total = Number(res.headers.get("Content-Length")) || 0;
  const type = res.headers.get("Content-Type") || "audio/mpeg";
  if (!res.body || !total) return res.blob();

  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    onFraction(Math.min(1, received / total));
  }
  return new Blob(chunks, { type });
}

async function loadOne(cache, url, onFraction) {
  const cached = cache ? await cache.match(url) : null;
  let blob;
  if (cached) {
    blob = await cached.blob();
  } else {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    blob = await readWithProgress(res, onFraction);
    if (cache) {
      try {
        await cache.put(url, new Response(blob, { headers: { "Content-Type": blob.type || "audio/mpeg" } }));
      } catch (e) {
        console.warn("Could not cache song (storage full?):", e);
      }
    }
  }
  blobUrls.set(url, URL.createObjectURL(blob));
}

// Loads all songs. onProgress(loaded, completed) is called as bytes arrive:
// `loaded` is fractional while songs are mid-download (e.g. 12.4, for a smooth
// progress bar); `completed` is the whole number of finished songs.
export async function preloadSongs(onProgress = () => {}) {
  const urls = allSongUrls();
  const fractions = new Array(urls.length).fill(0);
  let completed = 0;
  const report = () => onProgress(fractions.reduce((a, b) => a + b, 0), completed);

  const cache = await openCache();
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const i = next++;
      try {
        await loadOne(cache, urls[i], (f) => {
          fractions[i] = f;
          report();
        });
      } catch (e) {
        console.warn("Song preload failed, it will stream instead:", e);
      }
      fractions[i] = 1;
      completed += 1;
      report();
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, worker));
}
