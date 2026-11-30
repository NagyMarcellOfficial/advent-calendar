// The 5×5 calendar grid: slots, cards (cover + play/restart), highlights,
// drag-and-drop swapping, daily unlocks and flipping to the name side.
//
// Structure of one slot:
//   .cell (fixed per slot; drop target; .unlocked / .flipped)
//     .cell-inner (rotates on flip)
//       .face.front  → highlight overlay, slot number, the movable .card
//       .face.back   → the slot's name (from config cell with the same id)
import { store, saveState, GRID_SIZE, imageUrl, cellById } from "./store.js";
import { togglePlay, restartSong } from "./audio.js";
import { unlockedCount } from "./dates.js";

const ICON_PLAY = '<svg class="icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const ICON_PAUSE = '<svg class="icon-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>';
const ICON_RESTART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1.5L6.5 6.5l5.5 5V8a5.5 5.5 0 1 1-5.5 5.5H4.2A7.8 7.8 0 1 0 12 5.7z"/></svg>';

const gridEl = document.getElementById("grid");
const cellsBySlot = {};  // slot (1..25) -> .cell
const frontsBySlot = {}; // slot (1..25) -> .face.front (where the card lives)
const namesBySlot = {};  // slot (1..25) -> .name element
const cardsById = {};    // song id -> card element

// DOM index (row-major from the top-left) -> slot number (1 bottom-left, 25 top-right)
function slotForIndex(index) {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  return (GRID_SIZE - 1 - row) * GRID_SIZE + col + 1;
}

const slotOf = (el) => Number(el.closest(".cell").dataset.slot);

export function buildGrid() {
  gridEl.innerHTML = "";
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const slot = slotForIndex(i);
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.slot = slot;

    const inner = document.createElement("div");
    inner.className = "cell-inner";

    const front = document.createElement("div");
    front.className = "face front";

    const overlay = document.createElement("div");
    overlay.className = "overlay";

    const number = document.createElement("span");
    number.className = "slot-number";
    number.textContent = slot;

    front.append(overlay, number);

    const back = document.createElement("div");
    back.className = "face back";
    back.draggable = true; // a flipped cell can still be dragged
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = cellById(slot)?.name || "";
    back.appendChild(name);

    inner.append(front, back);
    cell.appendChild(inner);
    cell.addEventListener("click", () => toggleFlip(cell));

    cellsBySlot[slot] = cell;
    frontsBySlot[slot] = front;
    namesBySlot[slot] = name;
    gridEl.appendChild(cell);
  }

  store.config.cells.forEach((c) => {
    cardsById[c.id] = createCard(c);
  });

  placeCards();
  renderHighlights();
  renderUnlocks();
  initDragAndDrop();
  initNameFitting();

  // Unlock the next slot at midnight while the page stays open, and after
  // the laptop wakes from sleep.
  setInterval(renderUnlocks, 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) renderUnlocks();
  });
}

// Put every card into the slot `store.state.order` says.
export function placeCards() {
  store.state.order.forEach((id, i) => frontsBySlot[i + 1].appendChild(cardsById[id]));
}

function createCard(c) {
  const card = document.createElement("div");
  card.className = "card";
  card.draggable = true;
  card.dataset.id = c.id;

  const img = document.createElement("img");
  img.src = imageUrl(c);
  img.alt = "Song cover"; // neutral on purpose — no spoilers
  img.draggable = false;

  const controls = document.createElement("div");
  controls.className = "controls";

  const playBtn = document.createElement("div");
  playBtn.className = "play-btn";
  playBtn.setAttribute("role", "button");
  playBtn.setAttribute("aria-label", "Play / pause");
  playBtn.innerHTML = ICON_PLAY + ICON_PAUSE;
  playBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // don't flip the cell
    togglePlay(c.id);
  });

  const restartBtn = document.createElement("div");
  restartBtn.className = "restart-btn";
  restartBtn.setAttribute("role", "button");
  restartBtn.setAttribute("aria-label", "Restart song");
  restartBtn.innerHTML = ICON_RESTART;
  restartBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // don't flip the cell
    restartSong(c.id);
  });

  controls.append(playBtn, restartBtn);
  card.append(img, controls);
  return card;
}

export function renderHighlights() {
  Object.entries(frontsBySlot).forEach(([slot, front]) => {
    const overlay = front.querySelector(".overlay");
    overlay.classList.remove("correct", "wrong");
    const h = store.state.highlights[slot];
    if (h) overlay.classList.add(h);
  });
}

// ---------- Unlocks & flipping ----------
// Slots 1..unlockedCount() are unlocked: light green and flippable.
export function renderUnlocks() {
  const count = unlockedCount();
  Object.entries(cellsBySlot).forEach(([slot, cell]) => {
    const unlocked = Number(slot) <= count;
    cell.classList.toggle("unlocked", unlocked);
    if (!unlocked) cell.classList.remove("flipped");
  });
}

// Flip state is deliberately not saved: every cell starts on its cover.
function toggleFlip(cell) {
  if (!cell.classList.contains("unlocked")) return;
  cell.classList.toggle("flipped");
}

// ---------- Name fitting ----------
// Largest font size at which the name fits in at most two lines without any
// word being wider than the cell (words are never broken).
function fitName(nameEl) {
  const box = nameEl.parentElement;
  const maxPx = box.clientWidth * 0.26;
  let lo = 6;
  let hi = Math.max(lo, maxPx);
  const fits = (px) => {
    nameEl.style.fontSize = `${px}px`;
    const lineH = px * 1.15;
    const lines = Math.round(nameEl.offsetHeight / lineH);
    return nameEl.scrollWidth <= nameEl.clientWidth + 0.5 && lines <= 2;
  };
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  nameEl.style.fontSize = `${lo}px`;
}

function fitAllNames() {
  Object.values(namesBySlot).forEach(fitName);
}

function initNameFitting() {
  fitAllNames();
  if (document.fonts) document.fonts.ready.then(fitAllNames);
  let t = null;
  window.addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(fitAllNames, 120);
  });
}

// ---------- Drag & swap ----------
function swapSlots(a, b) {
  const { state } = store;
  const idA = state.order[a - 1];
  const idB = state.order[b - 1];
  state.order[a - 1] = idB;
  state.order[b - 1] = idA;

  frontsBySlot[a].appendChild(cardsById[idB]);
  frontsBySlot[b].appendChild(cardsById[idA]);

  // Show the new covers.
  cellsBySlot[a].classList.remove("flipped");
  cellsBySlot[b].classList.remove("flipped");

  delete state.highlights[a];
  delete state.highlights[b];
  renderHighlights();
  saveState();
}

function initDragAndDrop() {
  let dragSourceSlot = null;
  let dragCard = null;
  let dropTargetCell = null;

  const clearDropTarget = () => {
    if (dropTargetCell) dropTargetCell.classList.remove("drop-target");
    dropTargetCell = null;
  };

  gridEl.addEventListener("dragstart", (e) => {
    // Drag starts either from a card (front) or from a flipped cell's back.
    const handle = e.target.closest && e.target.closest(".card, .face.back");
    if (!handle) return;
    dragSourceSlot = slotOf(handle);
    dragCard = frontsBySlot[dragSourceSlot].querySelector(".card");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(dragSourceSlot));
    requestAnimationFrame(() => dragCard && dragCard.classList.add("dragging"));
  });

  gridEl.addEventListener("dragover", (e) => {
    if (dragSourceSlot === null) return;
    const cell = e.target.closest(".cell");
    if (!cell || Number(cell.dataset.slot) === dragSourceSlot) {
      clearDropTarget();
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (cell !== dropTargetCell) {
      clearDropTarget();
      dropTargetCell = cell;
      cell.classList.add("drop-target");
    }
  });

  gridEl.addEventListener("dragleave", (e) => {
    if (dropTargetCell && !dropTargetCell.contains(e.relatedTarget)) clearDropTarget();
  });

  gridEl.addEventListener("drop", (e) => {
    e.preventDefault();
    const cell = e.target.closest(".cell");
    if (cell && dragSourceSlot !== null) {
      const targetSlot = Number(cell.dataset.slot);
      if (targetSlot !== dragSourceSlot) swapSlots(dragSourceSlot, targetSlot);
    }
    clearDropTarget();
  });

  gridEl.addEventListener("dragend", () => {
    if (dragCard) dragCard.classList.remove("dragging");
    dragCard = null;
    dragSourceSlot = null;
    clearDropTarget();
  });
}
