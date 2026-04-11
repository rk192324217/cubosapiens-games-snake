/* ============================================================
   Cubosapiens Snake Game — game.js
   Vanilla JS, no dependencies
   ============================================================ */

// ── Constants ────────────────────────────────────────────────
const COLS = 18;
const ROWS = 18;
const CELL = 20;

const SNAKE_TYPES  = ['Classic', 'Neon', 'Dotted', 'Scale', 'Rope', 'Pixel'];
const SNAKE_COLORS = [
  '#39FF14', '#00BFFF', '#FF4500', '#FFD700',
  '#FF69B4', '#FFFFFF', '#7B2FBE', '#FF8C00',
  '#00CED1', '#ADFF2F', '#E24B4A', '#AFA9EC'
];
const FOOD_TYPES   = ['🍎', '⭐', '💎', '🍄', '🪙', '🔥'];
const FOOD_COLORS  = ['#E24B4A', '#FFD700', '#00BFFF', '#FF69B4', '#7B2FBE', '#39FF14'];
const SPEEDS       = [null, 180, 130, 90, 55];
const SPEED_LABELS = ['', 'Slow', 'Normal', 'Fast', 'Insane'];

// ── State ────────────────────────────────────────────────────
const cfg = {
  snakeType:  0,
  snakeColor: '#39FF14',
  foodType:   0,
  foodColor:  '#E24B4A',
  mode:       'classic',
  speed:      2
};

let hiScore   = 0;
let snake     = [];
let dir       = { x: 1, y: 0 };
let nextDir   = { x: 1, y: 0 };
let food      = { x: 0, y: 0 };
let walls     = [];
let score     = 0;
let gameLoop  = null;
let paused    = false;
let dead      = false;

// ── Screen Management ────────────────────────────────────────
const screens = ['splash', 'menu', 'custom', 'mode', 'game', 'over'];

function showScreen(name) {
  screens.forEach(s => {
    const el = document.getElementById('screen-' + s);
    el.classList.remove('active');
  });
  document.getElementById('screen-' + name).classList.add('active');
}

// ── Build Customise UI ───────────────────────────────────────
function buildCustomUI() {
  // Snake types
  const stContainer = document.getElementById('snake-types');
  stContainer.innerHTML = SNAKE_TYPES.map((t, i) =>
    `<button class="opt-btn${i === cfg.snakeType ? ' selected' : ''}" data-idx="${i}">${t}</button>`
  ).join('');
  stContainer.querySelectorAll('.opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      cfg.snakeType = +btn.dataset.idx;
      buildCustomUI();
    });
  });

  // Snake colors
  const scContainer = document.getElementById('snake-colors');
  scContainer.innerHTML = SNAKE_COLORS.map(c =>
    `<div class="color-dot${c === cfg.snakeColor ? ' selected' : ''}" style="background:${c}" data-color="${c}"></div>`
  ).join('');
  scContainer.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      cfg.snakeColor = dot.dataset.color;
      buildCustomUI();
    });
  });

  // Food types
  const ftContainer = document.getElementById('food-types');
  ftContainer.innerHTML = FOOD_TYPES.map((f, i) =>
    `<button class="opt-btn food-opt${i === cfg.foodType ? ' selected' : ''}" data-idx="${i}">${f}</button>`
  ).join('');
  ftContainer.querySelectorAll('.opt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      cfg.foodType = +btn.dataset.idx;
      buildCustomUI();
    });
  });

  // Food colors
  const fcContainer = document.getElementById('food-colors');
  fcContainer.innerHTML = FOOD_COLORS.map(c =>
    `<div class="color-dot${c === cfg.foodColor ? ' selected' : ''}" style="background:${c}" data-color="${c}"></div>`
  ).join('');
  fcContainer.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      cfg.foodColor = dot.dataset.color;
      buildCustomUI();
    });
  });
}

// ── Mode Selection ───────────────────────────────────────────
function selectMode(mode) {
  cfg.mode = mode;
  ['classic', 'infinity', 'walls'].forEach(m => {
    document.getElementById('mc-' + m).classList.toggle('selected', m === mode);
  });
}

// ── Game Logic ───────────────────────────────────────────────
function placeFood() {
  let f;
  do {
    f = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS)
    };
  } while (
    snake.some(s => s.x === f.x && s.y === f.y) ||
    walls.some(w => w.x === f.x && w.y === f.y)
  );
  food = f;
}

function startGame() {
  const canvas = document.getElementById('game-canvas');
  canvas.width  = COLS * CELL;
  canvas.height = ROWS * CELL;

  document.getElementById('mode-label').textContent = cfg.mode.toUpperCase();
  document.getElementById('hi-val').textContent = hiScore;

  snake   = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
  dir     = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score   = 0;
  paused  = false;
  dead    = false;
  walls   = [];

  if (cfg.mode === 'walls') {
    for (let i = 0; i < 10; i++) {
      let wx, wy;
      do {
        wx = 2 + Math.floor(Math.random() * (COLS - 4));
        wy = 2 + Math.floor(Math.random() * (ROWS - 4));
      } while (snake.some(s => s.x === wx && s.y === wy));
      walls.push({ x: wx, y: wy });
    }
  }

  placeFood();
  updateScore();
  clearInterval(gameLoop);
  gameLoop = setInterval(tick, SPEEDS[cfg.speed]);
  showScreen('game');
}

function tick() {
  if (paused || dead) return;

  dir = nextDir;
  let nx = snake[0].x + dir.x;
  let ny = snake[0].y + dir.y;

  if (cfg.mode === 'infinity') {
    nx = (nx + COLS) % COLS;
    ny = (ny + ROWS) % ROWS;
  } else {
    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) { endGame(); return; }
  }

  if (snake.some(s => s.x === nx && s.y === ny)) { endGame(); return; }
  if (walls.some(w => w.x === nx && w.y === ny))  { endGame(); return; }

  snake.unshift({ x: nx, y: ny });

  if (nx === food.x && ny === food.y) {
    score++;
    updateScore();
    placeFood();
  } else {
    snake.pop();
  }

  draw();
}

function setDir(dx, dy) {
  if (dx !== 0 && dir.x !== 0) return;
  if (dy !== 0 && dir.y !== 0) return;
  nextDir = { x: dx, y: dy };
}

function togglePause() {
  paused = !paused;
  if (!paused) draw();
}

function updateScore() {
  document.getElementById('score-val').textContent = score;
  if (score > hiScore) hiScore = score;
  document.getElementById('hi-val').textContent = hiScore;
  document.getElementById('menu-hi').textContent = hiScore;
}

function endGame() {
  clearInterval(gameLoop);
  dead = true;
  drawDead();
  setTimeout(() => {
    document.getElementById('over-score').textContent = score;
    document.getElementById('over-best').textContent =
      (score >= hiScore && score > 0) ? '🏆 NEW BEST!' : 'Best: ' + hiScore;
    showScreen('over');
  }, 700);
}

// ── Drawing ──────────────────────────────────────────────────
function draw() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = '#0a0a14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Grid dots
  ctx.fillStyle = 'rgba(83,74,183,0.15)';
  for (let x = 0; x < COLS; x++) {
    for (let y = 0; y < ROWS; y++) {
      ctx.beginPath();
      ctx.arc(x * CELL + CELL / 2, y * CELL + CELL / 2, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Walls mode obstacles
  if (cfg.mode === 'walls') {
    walls.forEach(w => {
      ctx.fillStyle = '#3C3489';
      ctx.beginPath();
      ctx.roundRect(w.x * CELL + 1, w.y * CELL + 1, CELL - 2, CELL - 2, 2);
      ctx.fill();
    });
  }

  // Infinity edge glow
  if (cfg.mode === 'infinity') {
    const gL = ctx.createLinearGradient(0, 0, CELL, 0);
    gL.addColorStop(0, 'rgba(127,119,221,0.3)');
    gL.addColorStop(1, 'transparent');
    ctx.fillStyle = gL;
    ctx.fillRect(0, 0, CELL, canvas.height);

    const gR = ctx.createLinearGradient(canvas.width - CELL, 0, canvas.width, 0);
    gR.addColorStop(0, 'transparent');
    gR.addColorStop(1, 'rgba(127,119,221,0.3)');
    ctx.fillStyle = gR;
    ctx.fillRect(canvas.width - CELL, 0, CELL, canvas.height);
  }

  // Food
  ctx.font = (CELL - 2) + 'px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = cfg.foodColor;
  ctx.shadowBlur = 8;
  ctx.fillText(FOOD_TYPES[cfg.foodType], food.x * CELL + CELL / 2, food.y * CELL + CELL / 2);
  ctx.shadowBlur = 0;

  // Snake segments
  snake.forEach((s, i) => {
    const alpha = i === 0 ? 1 : Math.max(0.3, 1 - (i / snake.length) * 0.6);
    ctx.globalAlpha = alpha;
    drawSegment(ctx, s, i);
    ctx.globalAlpha = 1;
  });
}

function drawSegment(ctx, s, i) {
  const x   = s.x * CELL;
  const y   = s.y * CELL;
  const col = cfg.snakeColor;
  const pad = 1;

  switch (cfg.snakeType) {
    case 0: // Classic blocks
      ctx.fillStyle = i === 0 ? '#FFFFFF' : col;
      ctx.beginPath();
      ctx.roundRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2, 2);
      ctx.fill();
      if (i === 0) {
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(x + 6, y + 7, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 13, y + 7, 2, 0, Math.PI * 2); ctx.fill();
      }
      break;

    case 1: // Neon tube
      ctx.strokeStyle = i === 0 ? '#FFFFFF' : col;
      ctx.lineWidth = 2;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, CELL / 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      break;

    case 2: // Dotted circles
      ctx.fillStyle = i === 0 ? '#FFFFFF' : col;
      ctx.beginPath();
      ctx.arc(x + CELL / 2, y + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 3: // Scale triangles
      ctx.fillStyle = i === 0 ? '#FFFFFF' : col;
      ctx.beginPath();
      ctx.moveTo(x + CELL / 2, y + pad);
      ctx.lineTo(x + CELL - pad, y + CELL - pad);
      ctx.lineTo(x + pad, y + CELL - pad);
      ctx.closePath();
      ctx.fill();
      break;

    case 4: // Rope
      ctx.strokeStyle = i === 0 ? '#FFFFFF' : col;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + pad + 2, y + CELL / 2);
      ctx.lineTo(x + CELL - pad - 2, y + CELL / 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1;
      for (let n = 0; n < 3; n++) {
        ctx.beginPath();
        ctx.moveTo(x + 4 + n * 4, y + CELL / 2 - 3);
        ctx.lineTo(x + 6 + n * 4, y + CELL / 2 + 3);
        ctx.stroke();
      }
      break;

    case 5: // Pixel art
    default:
      ctx.fillStyle = i === 0 ? '#FFFFFF' : col;
      const px = 3;
      [[0, 0], [px, 0], [0, px], [px, px]].forEach(([ox, oy]) => {
        ctx.fillRect(x + 3 + ox, y + 3 + oy, px - 1, px - 1);
      });
      break;
  }
}

function drawDead() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(163,45,45,0.4)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#E24B4A';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);
}

// ── Splash Animation ─────────────────────────────────────────
function initSplash() {
  const canvas = document.getElementById('splash-canvas');
  const ctx    = canvas.getContext('2d');
  const SCOLS  = Math.floor(canvas.width / CELL);
  const SROWS  = Math.floor(canvas.height / CELL);
  let splSnake = [{ x: 2, y: 2 }, { x: 1, y: 2 }, { x: 0, y: 2 }];
  let sdx = 1, sdy = 0, tick = 0;

  function frame() {
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    tick++;
    if (tick % 8 === 0) {
      const h  = splSnake[0];
      let nx = h.x + sdx, ny = h.y + sdy;
      if (nx >= SCOLS) nx = 0;
      if (nx < 0)      nx = SCOLS - 1;
      if (ny >= SROWS) ny = 0;
      if (ny < 0)      ny = SROWS - 1;
      if (tick % 40 === 0) {
        if (Math.random() < 0.5) { sdx = sdx === 0 ? (Math.random() < 0.5 ? 1 : -1) : 0; }
        else                     { sdy = sdy === 0 ? (Math.random() < 0.5 ? 1 : -1) : 0; }
        if (sdx === 0 && sdy === 0) sdx = 1;
      }
      splSnake.unshift({ x: nx, y: ny });
      if (splSnake.length > 12) splSnake.pop();
    }
    splSnake.forEach((s, i) => {
      const alpha = 1 - i / splSnake.length;
      ctx.fillStyle = i === 0
        ? `rgba(238,237,254,${alpha})`
        : `rgba(127,119,221,${alpha})`;
      ctx.beginPath();
      ctx.roundRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2, 3);
      ctx.fill();
    });
    requestAnimationFrame(frame);
  }
  frame();
}

// ── Keyboard Controls ────────────────────────────────────────
document.addEventListener('keydown', e => {
  const map = {
    ArrowUp:    [0, -1], ArrowDown:  [0, 1],
    ArrowLeft:  [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
  };
  const d = map[e.key];
  if (d) { setDir(d[0], d[1]); e.preventDefault(); }
  if (e.key === ' ') { togglePause(); e.preventDefault(); }
}, { passive: false });

// ── Event Listeners ──────────────────────────────────────────
function initEventListeners() {
  // Splash
  document.getElementById('btn-splash-start').addEventListener('click', () => showScreen('menu'));

  // Menu
  document.getElementById('btn-play').addEventListener('click', () => showScreen('mode'));
  document.getElementById('btn-customise').addEventListener('click', () => { buildCustomUI(); showScreen('custom'); });
  document.getElementById('btn-hiscore').addEventListener('click', () => alert('Best score: ' + hiScore));

  // Customise
  document.getElementById('btn-custom-back').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-custom-play').addEventListener('click', () => showScreen('mode'));

  // Mode select cards
  document.querySelectorAll('.mode-card').forEach(card => {
    card.addEventListener('click', () => selectMode(card.dataset.mode));
  });

  // Speed slider
  const speedSlider = document.getElementById('speed-slider');
  speedSlider.addEventListener('input', () => {
    cfg.speed = +speedSlider.value;
    document.getElementById('speed-label').textContent = SPEED_LABELS[cfg.speed];
  });

  // Mode screen
  document.getElementById('btn-mode-back').addEventListener('click', () => showScreen('menu'));
  document.getElementById('btn-start').addEventListener('click', startGame);

  // D-pad buttons
  document.getElementById('dp-up').addEventListener('click',    () => setDir(0, -1));
  document.getElementById('dp-down').addEventListener('click',  () => setDir(0, 1));
  document.getElementById('dp-left').addEventListener('click',  () => setDir(-1, 0));
  document.getElementById('dp-right').addEventListener('click', () => setDir(1, 0));
  document.getElementById('dp-pause').addEventListener('click', togglePause);

  // Touch events for d-pad (prevent scrolling)
  ['dp-up','dp-down','dp-left','dp-right'].forEach(id => {
    document.getElementById(id).addEventListener('touchstart', e => {
      e.preventDefault();
      document.getElementById(id).click();
    }, { passive: false });
  });

  // Game menu
  document.getElementById('btn-game-menu').addEventListener('click', () => {
    clearInterval(gameLoop);
    showScreen('menu');
  });

  // Game over
  document.getElementById('btn-retry').addEventListener('click', startGame);
  document.getElementById('btn-over-custom').addEventListener('click', () => { buildCustomUI(); showScreen('custom'); });
  document.getElementById('btn-over-menu').addEventListener('click', () => showScreen('menu'));
}

// ── Init ─────────────────────────────────────────────────────
function init() {
  initEventListeners();
  buildCustomUI();
  initSplash();
}

document.addEventListener('DOMContentLoaded', init);
