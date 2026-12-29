const DESIGNS_PAGE = "./designs.html";
const FRAME_WIDTH = 1512; // Width of the Figma frame; everything scales from it.
const FEED_STEP = 12;

const stage = document.getElementById("stage");
const canvas = document.getElementById("canvas");
const layer = document.getElementById("projects");
const intro = document.getElementById("intro");
const clearing = document.getElementById("clearing");
const hint = document.getElementById("hint");
const motionButton = document.getElementById("motion");
const moreButton = document.getElementById("more");
const isFeed = window.matchMedia("(max-width: 760px)");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const wrap = (value, size) => ((((value + size / 2) % size) + size) % size) - size / 2;

/* ---------- Cards ---------- */

const cards = window.PROJECTS.map((project, index) => {
  const isCaseStudy = project.kind === "case-study";
  const element = document.createElement("a");
  element.className = "project";
  element.draggable = false;
  element.href = `${DESIGNS_PAGE}?${project.kind}=${project.slug}`;
  element.style.setProperty("--ratio", project.w / project.h);
  element.classList.toggle("is-extra", index >= FEED_STEP);

  const frame = document.createElement("span");
  frame.className = "project-frame";
  const image = document.createElement("img");
  image.alt = "";
  image.decoding = "async";
  image.draggable = false;
  image.width = project.w;
  image.height = project.h;
  frame.append(image);

  const meta = document.createElement("span");
  meta.className = "project-meta";
  const title = document.createElement("span");
  title.className = "project-title";
  title.textContent = project.title;
  meta.append(title);
  if (isCaseStudy) { // Explorations leave this spot empty.
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "Case study";
    meta.append(tag);
  }
  element.append(frame, meta);
  element.setAttribute("aria-label", `${project.title}, ${isCaseStudy ? "Case study" : "Exploration"}`); // Its text is not drawn while it is far away.

  return { ...project, element, image, src: `./site/thumbs/${project.slug}.webp`, small: `./site/thumbs/small/${project.slug}.webp`, x: 0, y: 0, width: 0, height: 0, shown: null };
});
layer.append(...cards.map((card) => card.element));

function loadImage(card) {
  if (card.image.getAttribute("src")) return;
  // The browser takes the 640px picture unless the screen is sharp or big enough to need the 1000px one.
  card.image.sizes = isFeed.matches ? "calc(100vw - 44px)" : `${Math.ceil(card.width * card.size * scale)}px`;
  card.image.srcset = `${card.small} 640w, ${card.src} 1000w`;
  card.image.src = card.src;
}

/* ---------- Layout: uneven columns that repeat in every direction ---------- */

// Far, middle and near: how fast a design moves, and how big it looks.
const LEVELS = [
  { depth: 0.94, size: 0.86 },
  { depth: 1, size: 0.98 },
  { depth: 1.06, size: 1.1 },
];
const CAPTION = 47;
const GAP_X = 48;
const GAP_Y = 60;
const COLUMNS = [340, 430, 400, 420, 310, 390, 330, 425, 360, 400];
const CENTRE = 2;

// Repeatable "random" numbers, so the layout is the same on every visit.
let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function layOut() {
  const find = (slug) => cards.find((card) => card.slug === slug);
  const left = find("second-wallet-advanced-loan-management-system");
  const right = find("pharmachain-medicine-access-and-delivery");
  const above = find("swiftwings-case-study");
  const below = find("edulaunchbox-case-study");
  const behindIntro = find("isometric-icons");
  const reserved = [left, right, above, below, behindIntro].filter(Boolean);

  const rest = cards.filter((card) => !reserved.includes(card));
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }

  const chosenLevels = new Map([[left, 1], [right, 2], [above, 2], [below, 1]]);
  const columns = COLUMNS.map((width) => ({ width, cards: [], height: 0 }));
  const add = (column, card) => {
    if (!card) return;
    const ratio = card.w / card.h;
    const share = reserved.includes(card) ? 1 : 0.78 + random() * 0.22;
    card.width = Math.round(ratio < 0.9 ? Math.min(column.width, 215 + random() * 80) : column.width * share);
    card.height = Math.round((card.width - 4) / ratio + 4 + CAPTION);
    column.cards.push(card);
    column.height += card.height + GAP_Y;
  };

  add(columns[CENTRE], behindIntro);
  add(columns[CENTRE], below);
  add(columns[CENTRE - 1], left);
  add(columns[CENTRE + 1], right);
  const aboveHeight = above ? (columns[CENTRE].width * above.h) / above.w + CAPTION + GAP_Y : 0;
  columns[CENTRE].height += aboveHeight;
  rest.forEach((card) => add(columns.reduce((a, b) => (b.height < a.height ? b : a)), card));
  columns[CENTRE].height -= aboveHeight;
  add(columns[CENTRE], above);

  const height = Math.max(...columns.map((column) => column.height));
  const width = COLUMNS.reduce((sum, value) => sum + value + GAP_X, 0);
  const centreX = COLUMNS.slice(0, CENTRE).reduce((sum, value) => sum + value + GAP_X, 0) + COLUMNS[CENTRE] / 2;

  let columnX = -centreX;
  columns.forEach((column, index) => {
    const gap = GAP_Y + (height - column.height) / column.cards.length;
    let y = -height * random();
    if (index === CENTRE) y = -column.cards[0].height / 2;
    if (index === CENTRE - 1) y = -290;
    if (index === CENTRE + 1) y = -320;
    column.cards.forEach((card, order) => {
      const spare = column.width - card.width;
      card.x = columnX + spare * [0, 1, 0.5][order % 3] + card.width / 2;
      card.y = y + card.height / 2;
      card.level = chosenLevels.get(card) ?? (index + order) % LEVELS.length;
      Object.assign(card, LEVELS[card.level]);
      card.element.style.setProperty("--w", `${card.width}px`);
      card.element.dataset.level = card.level;
      y += card.height + gap;
    });
    columnX += column.width + GAP_X;
  });
  return { width, height };
}
const tile = layOut();

/* ---------- Movement ---------- */

const MAX_SPEED = 300; // Canvas pixels per second with the mouse at the edge.
const DEAD_ZONE = 0.16; // Share of the screen around the middle where nothing moves.
const IDLE = { x: -16, y: -9 };
// Distance from the edge of the text to the mouse: the name is solid within FULL and hidden beyond GONE.
const NAME_FULL = 60;
const NAME_GONE = 150;

let scale = 1;
let view = { w: 0, h: 0 };
const camera = { x: 0, y: 0 };
const velocity = { x: 0, y: 0 };
const lean = { x: 0, y: 0 };
let mouse = null;
let nameTarget = 1; // 1 shows the name, 0 hides it.
let nameShown = 1;
let drag = null;
let glide = null;
let suppressClick = false;
let paused = reduceMotion.matches;
let pausedByView = false; // After closing a design, wait for the mouse before drifting again.
let homeVisible = true;
let frameId = 0;
let lastTime = 0;

function measure() {
  // Big screens show more designs instead of bigger ones. Only very wide ones zoom in, so the canvas always fills them.
  scale = Math.max(clamp(window.innerWidth / FRAME_WIDTH, 0.72, 1.15), window.innerWidth / 3300);
  view = { w: stage.clientWidth / scale, h: stage.clientHeight / scale };
  canvas.style.transform = isFeed.matches ? "" : `scale(${scale})`;
}

function pull(position) {
  const amount = Math.max(0, Math.abs(position) - DEAD_ZONE) / (1 - DEAD_ZONE);
  return Math.sign(position) * Math.min(1, amount) ** 1.4;
}

function targetVelocity() {
  if (paused || pausedByView || drag || document.getElementById("search").open || isSettling() || mouse?.over === "intro") return { x: 0, y: 0 };
  if (!mouse) return IDLE;
  const speed = MAX_SPEED * (mouse.over === "card" ? 0.4 : 1); // Slower over a card, so it is easy to click.
  return { x: -pull(mouse.x) * speed, y: -pull(mouse.y) * speed };
}

function nameFor(event) {
  const box = stage.getBoundingClientRect();
  const x = Math.abs(event.clientX - box.left - box.width / 2) / scale;
  const y = Math.abs(event.clientY - box.top - box.height / 2) / scale;
  const distance = Math.hypot(Math.max(0, x - 168), Math.max(0, y - 123));
  const t = clamp((NAME_GONE - distance) / (NAME_GONE - NAME_FULL), 0, 1);
  return t * t * (3 - 2 * t);
}

/* ---------- Side nav: darker icons over dark designs ---------- */

const GRID = 12;
const navIcons = SideNav.items;
function newSampler() {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  context.canvas.width = context.canvas.height = GRID;
  return context;
}
let sampler = newSampler();
let nextNavCheck = 0;

// A tiny brightness map of a design: 0 is black, 1 is white.
function brightnessOf(card) {
  if (!card.brightness && card.image.complete && card.image.naturalWidth) {
    sampler.imageSmoothingQuality = "high";
    sampler.fillStyle = "#fff";
    sampler.fillRect(0, 0, GRID, GRID);
    sampler.drawImage(card.image, 0, 0, GRID, GRID);
    let data;
    try {
      ({ data } = sampler.getImageData(0, 0, GRID, GRID));
    } catch {
      // Browsers block reading pixels when the page is opened straight from disk. Keep the normal icon colours.
      card.brightness = Array(GRID * GRID).fill(1);
      sampler = newSampler();
      return card.brightness;
    }
    card.brightness = Array.from({ length: GRID * GRID }, (_, i) => (data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114) / 255);
  }
  return card.brightness;
}

function brightnessAt(x, y) {
  let top = null;
  for (const card of cards) {
    if (!card.shown || (top && card.level < top.card.level)) continue;
    const column = (x - card.at.x) / card.size + card.width / 2 - 8;
    const row = (y - card.at.y) / card.size + card.height / 2 - 8;
    const across = column / (card.width - 16);
    const down = row / (card.height - 16 - CAPTION);
    if (across >= 0 && across < 1 && down >= 0 && down < 1) top = { card, across, down };
  }
  const map = top && brightnessOf(top.card);
  return map ? map[Math.floor(top.down * GRID) * GRID + Math.floor(top.across * GRID)] : null;
}

const needsHelp = (brightness, night) => brightness !== null && (night ? brightness > 0.34 : brightness < 0.62);
window.addEventListener("skychange", () => { nextNavCheck = 0; }); // sky.js

function tintNav(time) {
  if (time < nextNavCheck) return;
  nextNavCheck = time + 120;
  const box = stage.getBoundingClientRect();
  const night = root.classList.contains("is-night"); // By day the icons need help over dark designs, at night over light ones.
  navIcons.forEach((icon) => {
    const place = icon.getBoundingClientRect();
    const x = (place.left + place.width / 2 - box.left - box.width / 2) / scale;
    const y = (place.top + place.height / 2 - box.top - box.height / 2) / scale;
    icon.classList.toggle("is-over-dark", place.top < box.bottom && needsHelp(brightnessAt(x, y), night));
  });
}

/* ---------- Opening: designs drop in one by one, then the name ---------- */

const DROP_TIME = 950;
const DROP_SPREAD = 1300; // Time between the first and last design starting to fall.
const NAME_TIME = 900;
const CLEAR_TIME = 450; // The cards soften behind the text just before the name lands.
const NAME_HOLD = 1400; // Keep the name up for a moment, wherever the mouse is.
const EYE_SIZE = 2.4; // How much bigger a design looks as it starts, right in front of the viewer.
const LANDED = { spread: 1, size: 1, turn: 0, opacity: 1 };
const root = document.documentElement;
let opening = null;

function onScreen() {
  return cards.filter((card) => {
    const x = wrap(card.x + camera.x, tile.width) * card.depth;
    const y = wrap(card.y + camera.y, tile.height) * card.depth;
    return Math.abs(x) < (view.w + card.width * card.size) / 2 && Math.abs(y) < (view.h + card.height * card.size) / 2;
  });
}

function prepareOpening() {
  window.clearTimeout(window.openingTimer); // The script is running, so it reveals the name itself.
  const cameBack = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  if (reduceMotion.matches || cameBack || root.dataset.at !== "home" || !["", "#home"].includes(window.location.hash) || /[?&](read|view|case-study|design)=/.test(window.location.search)) {
    root.classList.remove("is-opening");
    return;
  }
  const first = isFeed.matches ? cards.slice(0, 3) : onScreen();
  // Far designs land first and near ones last, in a loose order within each level.
  if (!isFeed.matches) first.sort((a, b) => a.level + random() * 1.6 - (b.level + random() * 1.6));
  opening = { startedAt: 0, ready: false, nameAt: DROP_SPREAD + DROP_TIME - 200 };
  first.forEach((card, order) => {
    loadImage(card);
    card.delay = isFeed.matches ? order * 160 : (order / Math.max(1, first.length - 1)) * DROP_SPREAD;
    card.turn = (random() - 0.5) * 9;
    card.element.style.setProperty("--delay", `${card.delay}ms`);
  });
  // Wait for the first pictures, so no empty frames fall in, but never for long.
  const pictures = Promise.all(first.map((card) => card.image.decode().catch(() => {})));
  Promise.race([pictures, new Promise((done) => window.setTimeout(done, 1800))]).then(() => {
    if (!opening) return;
    opening.ready = true;
    if (isFeed.matches) playFeedOpening();
  });
}

function dropOf(card, time) {
  if (card.delay === undefined) return LANDED; // Off screen.
  if (!opening.startedAt) return { ...LANDED, opacity: 0 };
  const t = clamp((time - opening.startedAt - card.delay) / DROP_TIME, 0, 1);
  if (t === 1) return LANDED;
  const back = 0.55; // A slight overshoot, so each design settles as it lands.
  const landed = 1 + (back + 1) * (t - 1) ** 3 + back * (t - 1) ** 2;
  const left = 1 - landed;
  // Close to the eye, a design looks bigger and further from the middle of the view.
  return { spread: 1 + 0.5 * left, size: 1 + (EYE_SIZE - 1) * left, turn: card.turn * left, opacity: clamp(t * 3.2, 0, 1) };
}

function stepOpening(time) {
  if (!opening) return;
  if (!opening.startedAt) {
    if (!opening.ready) return;
    opening.startedAt = time;
  }
  const elapsed = time - opening.startedAt;
  if (elapsed > opening.nameAt) showName();
  if (elapsed > opening.nameAt + NAME_TIME + NAME_HOLD) finishOpening();
}

function showName() {
  if (!root.classList.contains("is-opening")) return;
  root.classList.remove("is-opening");
  root.classList.add("name-drop");
}

function finishOpening() {
  opening = null;
  root.classList.remove("name-drop");
}

function playFeedOpening() {
  root.classList.add("feed-drop");
  window.setTimeout(showName, 900);
  window.setTimeout(() => {
    root.classList.remove("feed-drop");
    finishOpening();
  }, 900 + NAME_TIME + 600);
}

// Designs hold still until the name has landed.
const isSettling = () => opening && root.classList.contains("is-opening");

let drawn = "";
function draw(time = lastTime) {
  // Nothing moved since the last frame: nothing to redraw.
  const state = [camera.x, camera.y, lean.x, lean.y, nameShown * 10, scale * 100, view.w, view.h].map((value) => value.toFixed(2)).join();
  if (!opening && state === drawn) return;
  drawn = opening ? "" : state;
  // Take turns: cards soften behind the text before it appears, and fill back in after it has gone.
  const nameOpacity = clamp((nameShown - 0.5) / 0.5, 0, 1);
  let room = clamp(nameShown / 0.5, 0, 1);
  if (opening) room = opening.startedAt ? clamp((time - opening.startedAt - opening.nameAt + CLEAR_TIME) / CLEAR_TIME, 0, 1) : 0;
  for (const card of cards) {
    // Perspective: near designs travel faster than far ones, and shift more as the mouse moves.
    const shift = (card.depth - LEVELS[0].depth) * 20;
    const x = wrap(card.x + camera.x, tile.width) * card.depth + lean.x * shift;
    const y = wrap(card.y + camera.y, tile.height) * card.depth + lean.y * shift;
    const gapX = Math.abs(x) - (card.width * card.size) / 2;
    const gapY = Math.abs(y) - (card.height * card.size) / 2;
    card.at = { x, y };
    if (gapX < view.w / 2 + 500 && gapY < view.h / 2 + 500) loadImage(card); // Early, so it is ready when it arrives.
    const near = gapX < view.w / 2 + 200 && gapY < view.h / 2 + 200;
    if (!near && card.shown === false) continue;
    if (card.shown !== near) card.element.classList.toggle("is-near", near);
    card.shown = near;
    const drop = opening ? dropOf(card, time) : LANDED;
    const size = card.size * drop.size;
    card.element.style.transform = `translate(${x * drop.spread - card.width / 2}px, ${y * drop.spread - card.height / 2}px) scale(${size}) rotate(${drop.turn}deg)`;
    if (card.drop === LANDED && drop === LANDED) continue;
    card.drop = drop;
    card.element.style.opacity = drop.opacity.toFixed(3);
    card.element.style.zIndex = drop === LANDED ? "" : 3; // Falling designs pass above landed ones.
  }
  intro.style.transform = `translate3d(${lean.x}px, ${lean.y}px, 0)`;
  clearing.style.transform = intro.style.transform;
  clearing.style.opacity = (room * room * (3 - 2 * room)).toFixed(3);
  intro.style.opacity = nameOpacity.toFixed(3);
  intro.style.pointerEvents = nameOpacity < 0.4 ? "none" : "";
}

const focusIn = (area) => area.contains(document.activeElement) && document.activeElement.matches(":focus-visible");

function tick(time) {
  frameId = 0;
  const seconds = clamp((time - lastTime) / 1000 || 0, 0, 0.05);
  lastTime = time;
  stepOpening(time);

  if (glide) {
    const ease = 1 - Math.exp(-seconds * 7);
    camera.x += glide.x * ease;
    camera.y += glide.y * ease;
    glide.x -= glide.x * ease;
    glide.y -= glide.y * ease;
    if (Math.hypot(glide.x, glide.y) < 0.5) glide = null;
  } else if (!drag) {
    const target = targetVelocity();
    const ease = 1 - Math.exp(-seconds * 3.2);
    velocity.x += (target.x - velocity.x) * ease;
    velocity.y += (target.y - velocity.y) * ease;
    // Keep a focused card still for people using a keyboard.
    if (!focusIn(layer)) {
      camera.x += velocity.x * seconds;
      camera.y += velocity.y * seconds;
    }
  }
  const nameWanted = opening || focusIn(intro) ? 1 : drag?.moved ? 0 : nameTarget;
  nameShown += (nameWanted - nameShown) * (1 - Math.exp(-seconds * 6));
  const leanEase = 1 - Math.exp(-seconds * 4);
  lean.x += ((mouse && !paused ? -mouse.x * 14 : 0) - lean.x) * leanEase;
  lean.y += ((mouse && !paused ? -mouse.y * 10 : 0) - lean.y) * leanEase;

  draw(time);
  tintNav(time);
  start();
}

function start() {
  if (!frameId && homeVisible && !isFeed.matches && !document.hidden && !window.DesignView.open) frameId = requestAnimationFrame(tick);
}

/* ---------- Mouse, touch and keyboard ---------- */

stage.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse") return;
  const box = stage.getBoundingClientRect();
  mouse = {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: ((event.clientY - box.top) / box.height) * 2 - 1,
    over: event.target.closest(".intro") ? "intro" : event.target.closest(".project") ? "card" : "",
  };
});
stage.addEventListener("pointerleave", () => { mouse = null; });
window.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse") nameTarget = nameFor(event);
});

stage.addEventListener("pointerdown", (event) => {
  if (isFeed.matches || event.button !== 0 || isSettling()) return;
  suppressClick = false;
  glide = null;
  velocity.x = velocity.y = 0;
  drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, time: event.timeStamp, moved: false };
});

window.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    drag.moved = true;
    stage.classList.add("is-dragging");
    stage.setPointerCapture(drag.id);
    hideHint();
  }
  const dx = (event.clientX - drag.x) / scale;
  const dy = (event.clientY - drag.y) / scale;
  const seconds = Math.max(0.001, (event.timeStamp - drag.time) / 1000);
  camera.x += dx;
  camera.y += dy;
  velocity.x = velocity.x * 0.6 + clamp(dx / seconds, -2600, 2600) * 0.4;
  velocity.y = velocity.y * 0.6 + clamp(dy / seconds, -2600, 2600) * 0.4;
  Object.assign(drag, { x: event.clientX, y: event.clientY, time: event.timeStamp });
});

function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (event.timeStamp - drag.time > 90) velocity.x = velocity.y = 0;
  suppressClick = drag.moved;
  drag = null;
  stage.classList.remove("is-dragging");
}
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);

// A drag that ends on a card must not open it.
stage.addEventListener("click", (event) => {
  if (!suppressClick) return;
  suppressClick = false;
  event.preventDefault();
  event.stopPropagation();
}, true);

// Sideways trackpad scrolling moves the canvas; up and down still moves between screens.
stage.addEventListener("wheel", (event) => {
  if (isFeed.matches || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  event.preventDefault();
  camera.x -= event.deltaX / scale;
}, { passive: false });

cards.forEach((card) => {
  card.element.addEventListener("focus", () => {
    if (isFeed.matches || window.DesignView.returning || !card.element.matches(":focus-visible")) return;
    stage.scrollTo(0, 0);
    // Bring the card to the right of the intro.
    const besideIntro = 168 + 120 + (card.width * card.size) / 2;
    glide = {
      x: besideIntro / card.depth - wrap(card.x + camera.x, tile.width),
      y: -wrap(card.y + camera.y, tile.height),
    };
  });
});

/* ---------- Controls ---------- */

function hideHint() {
  hint.classList.add("is-hidden");
}
hint.textContent = window.matchMedia("(hover: hover)").matches ? "Move your mouse or drag to explore" : "Drag to explore";
window.setTimeout(hideHint, 9000);

function showMotionState() {
  motionButton.textContent = paused ? "Play motion" : "Pause motion";
}
motionButton.addEventListener("click", () => {
  paused = !paused;
  showMotionState();
});

function updateFeed() {
  const hidden = cards.filter((card) => card.element.classList.contains("is-extra"));
  moreButton.hidden = !hidden.length;
  if (!isFeed.matches) return;
  cards.forEach((card) => {
    card.image.loading = "lazy";
    if (!card.element.classList.contains("is-extra")) loadImage(card);
  });
}
moreButton.addEventListener("click", () => {
  const next = cards.filter((card) => card.element.classList.contains("is-extra")).slice(0, FEED_STEP);
  next.forEach((card) => card.element.classList.remove("is-extra"));
  updateFeed();
  next[0]?.element.focus({ preventScroll: true });
});

/* ---------- Which section is on screen ---------- */

const sections = navIcons.map((item) => document.getElementById(item.dataset.section));
let marked = "";

function markSection() {
  const reading = root.classList.contains("is-reading");
  const current = reading ? "insights" : sections.filter((section, index) => !index || section.getBoundingClientRect().top < window.innerHeight / 2).at(-1).id;
  // The designs hold still as soon as you scroll away, and the blur between Work and Me comes in.
  const meTop = sections[1].getBoundingClientRect().top;
  const leaving = meTop < window.innerHeight * 0.97;
  homeVisible = !reading && !leaving;
  root.classList.toggle("is-leaving", leaving);
  if (reading || meTop < window.innerHeight * 0.35) navIcons.forEach((icon) => icon.classList.remove("is-over-dark"));
  else if (leaving && !isFeed.matches) tintNav(performance.now());
  start();
  if (current === marked) return;
  marked = root.dataset.at = current;
  SideNav.mark(navIcons.find((item) => item.dataset.section === current));
}

// Each section's cards fall into place the first time you reach it.
if ("IntersectionObserver" in window) {
  const arrivals = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove("unseen");
      arrivals.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -35% 0px" });
  document.querySelectorAll(".part").forEach((part) => {
    part.classList.add("unseen");
    arrivals.observe(part);
  });
}

function refresh() {
  measure();
  updateFeed();
  marked = "";
  markSection();
}
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", refresh);
document.addEventListener("visibilitychange", start);
// While a design is open on top, the canvas holds still, so closing it returns to the same spot.
window.addEventListener("designview", () => {
  velocity.x = velocity.y = 0;
  mouse = null;
  pausedByView = true;
  start();
});
window.addEventListener("pointermove", () => { pausedByView = false; }, { passive: true });

showMotionState();
refresh();
prepareOpening();
start();
