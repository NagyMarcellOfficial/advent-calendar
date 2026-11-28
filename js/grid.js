// The 5×5 calendar grid: slots, cards (cover + play/restart), highlights,
// and drag-and-drop swapping.
import { store, saveState, GRID_SIZE, imageUrl } from "./store.js";
import { togglePlay, restartSong } from "./audio.js";

const ICON_PLAY = '<svg class="icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const ICON_PAUSE = '<svg class="icon-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>';
const ICON_RESTART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V1.5L6.5 6.5l5.5 5V8a5.5 5.5 0 1 1-5.5 5.5H4.2A7.8 7.8 0 1 0 12 5.7z"/></svg>';

const gridEl = document.getElementById("grid");
const cellsBySlot = {}; // slot (1..25) -> cell element
const cardsById = {};   // song id -> card element

// DOM index (row-major from the top-left) -> slot number (1 bottom-left, 25 top-right)
function slotForIndex(index) {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  return (GRID_SIZE - 1 - row) * GRID_SIZE + col + 1;
}

export function showGridError(message) {
  gridEl.textContent = message;
}

export function buildGrid() {
  gridEl.innerHTML = "";
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const slot = slotForIndex(i);
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.slot = slot;

    const overlay = document.createElement("div");
    overlay.className = "overlay";

    const number = document.createElement("span");
    number.className = "slot-number";
    number.textContent = slot;

    cell.append(overlay, number);
    cellsBySlot[slot] = cell;
    gridEl.appendChild(cell);
  }

  store.config.cells.forEach((c) => {
    cardsById[c.id] = createCard(c);
  });

  placeCards();
  renderHighlights();
  initDragAndDrop();
}

// Put every card into the slot `store.state.order` says.
export function placeCards() {
  store.state.order.forEach((id, i) => cellsBySlot[i + 1].appendChild(cardsById[id]));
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
    e.stopPropagation();
    togglePlay(c.id);
  });

  const restartBtn = document.createElement("div");
  restartBtn.className = "restart-btn";
  restartBtn.setAttribute("role", "button");
  restartBtn.setAttribute("aria-label", "Restart song");
  restartBtn.innerHTML = ICON_RESTART;
  restartBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    restartSong(c.id);
  });

  controls.append(playBtn, restartBtn);
  card.append(img, controls);
  return card;
}

export function renderHighlights() {
  Object.entries(cellsBySlot).forEach(([slot, cell]) => {
    const overlay = cell.querySelector(".overlay");
    overlay.classList.remove("correct", "wrong");
    const h = store.state.highlights[slot];
    if (h) overlay.classList.add(h);
  });
}

// ---------- Drag & swap ----------
function swapSlots(a, b) {
  const { state } = store;
  const idA = state.order[a - 1];
  const idB = state.order[b - 1];
  state.order[a - 1] = idB;
  state.order[b - 1] = idA;

  cellsBySlot[a].appendChild(cardsById[idB]);
  cellsBySlot[b].appendChild(cardsById[idA]);

  delete state.highlights[a];
  delete state.highlights[b];
  renderHighlights();
  saveState();
}

function initDragAndDrop() {
  let dragSourceSlot = null;
  let dropTargetCell = null;

  const clearDropTarget = () => {
    if (dropTargetCell) dropTargetCell.classList.remove("drop-target");
    dropTargetCell = null;
  };

  gridEl.addEventListener("dragstart", (e) => {
    const card = e.target.closest && e.target.closest(".card");
    if (!card) return;
    dragSourceSlot = Number(card.parentElement.dataset.slot);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(dragSourceSlot));
    requestAnimationFrame(() => card.classList.add("dragging"));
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

  gridEl.addEventListener("dragend", (e) => {
    const card = e.target.closest && e.target.closest(".card");
    if (card) card.classList.remove("dragging");
    dragSourceSlot = null;
    clearDropTarget();
  });
}
