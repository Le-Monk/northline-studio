const world = document.getElementById("canvas-world");
const frame = document.querySelector(".canvas-frame");
const captureForm = document.getElementById("capture-form");
const captureList = document.getElementById("capture-list");
const assetCount = document.getElementById("asset-count");
const fileInput = document.getElementById("file-input");
const zoomReadout = document.getElementById("zoom-readout");

const initialAssets = [
  ["Email", "Client thread: retail launch"],
  ["Sketch", "Storefront rhythm study"],
  ["Document", "Creative brief v4"],
  ["Note", "Material story"],
  ["Palette", "Northline visual system"],
  ["Task", "Production handoff"],
];

let scale = 0.88;
let panX = 58;
let panY = 22;
let dragState = null;
let assetTotal = initialAssets.length;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

function applyTransform() {
  world.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  zoomReadout.textContent = `${Math.round(scale * 100)}%`;
}

function renderCaptureList() {
  captureList.innerHTML = "";
  initialAssets.slice(-8).reverse().forEach(([type, title]) => {
    const item = document.createElement("div");
    item.className = "capture-item";
    item.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(type)} captured on the shared board</span>`;
    captureList.append(item);
  });
  assetCount.textContent = `${assetTotal} assets`;
}

function getPoint(event) {
  if (event.touches && event.touches[0]) {
    return { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }
  return { x: event.clientX, y: event.clientY };
}

function beginDrag(event) {
  const target = event.target.closest(".draggable");
  const point = getPoint(event);

  if (!target) {
    dragState = {
      mode: "pan",
      startX: point.x,
      startY: point.y,
      originX: panX,
      originY: panY,
    };
    return;
  }

  const parentRect = target.offsetParent.getBoundingClientRect();
  dragState = {
    mode: "item",
    target,
    startX: point.x,
    startY: point.y,
    originLeft: parseFloat(target.style.left || 0),
    originTop: parseFloat(target.style.top || 0),
    parentRect,
  };

  target.style.zIndex = 20;
}

function moveDrag(event) {
  if (!dragState) {
    return;
  }

  const point = getPoint(event);
  const dx = point.x - dragState.startX;
  const dy = point.y - dragState.startY;

  if (dragState.mode === "pan") {
    panX = dragState.originX + dx;
    panY = dragState.originY + dy;
    applyTransform();
    return;
  }

  dragState.target.style.left = `${dragState.originLeft + dx / scale}px`;
  dragState.target.style.top = `${dragState.originTop + dy / scale}px`;
}

function endDrag() {
  if (dragState && dragState.target) {
    dragState.target.style.zIndex = "";
  }
  dragState = null;
}

function addAssetToBoard(type, title, detail) {
  const card = document.createElement("article");
  const classMap = {
    email: "email-card",
    sketch: "sketch-card",
    document: "document-card",
    note: "note-card",
  };
  const left = 210 + (assetTotal % 5) * 120;
  const top = 330 + (assetTotal % 4) * 92;

  card.className = `board-card ${classMap[type] || "note-card"} draggable`;
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
  card.innerHTML = `
    <span class="type-chip">${escapeHtml(type)}</span>
    <h3>${escapeHtml(title)}</h3>
    <p>${escapeHtml(detail || "Captured for spatial sorting, connection mapping, and project follow-through.")}</p>
  `;
  world.append(card);

  initialAssets.push([type[0].toUpperCase() + type.slice(1), title]);
  assetTotal += 1;
  renderCaptureList();
}

captureForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(captureForm);
  const type = formData.get("capture-type");
  const title = formData.get("capture-title-input") || "Untitled capture";
  const detail = formData.get("capture-detail") || "";

  addAssetToBoard(type, title, detail);
  captureForm.reset();
});

fileInput.addEventListener("change", () => {
  Array.from(fileInput.files).forEach((file) => {
    const type = file.type.includes("image") ? "sketch" : "document";
    addAssetToBoard(type, file.name, "Uploaded directly through quick capture.");
  });
  fileInput.value = "";
});

document.getElementById("zoom-in").addEventListener("click", () => {
  scale = Math.min(1.4, scale + 0.08);
  applyTransform();
});

document.getElementById("zoom-out").addEventListener("click", () => {
  scale = Math.max(0.55, scale - 0.08);
  applyTransform();
});

document.getElementById("reset-view").addEventListener("click", () => {
  scale = 0.88;
  panX = 58;
  panY = 22;
  applyTransform();
});

document.querySelectorAll(".task-card").forEach((task) => {
  task.addEventListener("mouseenter", () => {
    const linked = document.querySelector(`[data-id="${task.dataset.linked}"]`);
    if (linked) {
      linked.classList.add("is-linked");
    }
  });

  task.addEventListener("mouseleave", () => {
    document.querySelectorAll(".is-linked").forEach((item) => item.classList.remove("is-linked"));
  });
});

frame.addEventListener("pointerdown", beginDrag);
window.addEventListener("pointermove", moveDrag);
window.addEventListener("pointerup", endDrag);
frame.addEventListener("wheel", (event) => {
  event.preventDefault();
  const nextScale = scale + (event.deltaY > 0 ? -0.04 : 0.04);
  scale = Math.min(1.4, Math.max(0.55, nextScale));
  applyTransform();
});

renderCaptureList();
applyTransform();
