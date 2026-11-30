// Game configuration + persisted game state (localStorage), shared by all modules.

export const STORAGE_KEY = "lucaCalendar.v1";
export const GRID_SIZE = 5;
export const CHECKS_PER_DATE = 3;

// From each special date onward (until the next one) the first `count` slots can be checked.
export const CHECKPOINTS = [
  { day: 6, count: 8 },
  { day: 13, count: 15 },
  { day: 20, count: 22 },
  { day: 22, count: 25 },
];

// Single shared object so every module always sees the current config/state,
// even after a reset replaces `store.state`.
export const store = {
  config: null,
  state: null,
};

export async function loadConfig() {
  const res = await fetch("config.json", { cache: "no-cache" });
  if (!res.ok) throw new Error(`config.json: HTTP ${res.status}`);
  store.config = await res.json();
}

export function freshState(mock) {
  const checks = {};
  const solved = {};
  CHECKPOINTS.forEach((cp) => {
    checks[cp.day] = CHECKS_PER_DATE;
    solved[cp.day] = false;
  });
  return {
    order: [...store.config.initialOrder],
    checks,
    solved,
    highlights: {},
    highlightsSetAt: 0,
    mock: mock || { enabled: false, month: 10, day: 29 }, // month is 0-based (10 = November)
  };
}

function isValidOrder(order) {
  const { cells } = store.config;
  if (!Array.isArray(order) || order.length !== cells.length) return false;
  const ids = cells.map((c) => c.id).sort((a, b) => a - b);
  const sorted = [...order].sort((a, b) => a - b);
  return ids.every((id, i) => id === sorted[i]);
}

export function loadState() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    saved = null;
  }
  if (!saved || !isValidOrder(saved.order)) {
    store.state = freshState();
    return;
  }

  // Older saves stored only a December day for the mock date.
  if (saved.mock && saved.mock.month === undefined) saved.mock.month = 11;

  const base = freshState(saved.mock);
  store.state = {
    order: saved.order,
    checks: { ...base.checks, ...(saved.checks || {}) },
    solved: { ...base.solved, ...(saved.solved || {}) },
    highlights: saved.highlights || {},
    highlightsSetAt: Number(saved.highlightsSetAt) || 0,
    mock: { ...base.mock, ...(saved.mock || {}) },
  };
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
  } catch (e) {
    // Storage unavailable (private mode etc.) — the game still works for this session.
  }
  // Let anything showing game status (e.g. the dev panel) refresh.
  document.dispatchEvent(new Event("gamestatechange"));
}

// ---------- Config helpers ----------
export const cellById = (id) => store.config.cells.find((c) => c.id === id);
export const imageUrl = (cell) => store.config.imagesFolder + encodeURIComponent(cell.image) + ".png";
export const songUrl = (cell) => store.config.songsFolder + encodeURIComponent(cell.song);
export const winningSongUrl = () =>
  store.config.songsFolder + encodeURIComponent(store.config.winningSong);
