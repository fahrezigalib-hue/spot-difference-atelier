// Spot Difference Atelier — compare two hand-painted (procedural canvas) pictures,
// click every change before the clock runs out. Mouse or keyboard, fully offline.
import { LEVELS, PANEL_W, PANEL_H } from './scenes.js';
import { sfx, setMuted, isMuted } from './audio.js';

const W = 1280, H = 720;
const PANEL_Y = 138;
const PANEL_X = [36, 684];
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotMode = !!shot;

const store = {
  get(k, d) { try { const v = localStorage.getItem('sda-' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('sda-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const game = {
  state: 'title',           // title | play | pause | levelwin | gameover | complete
  level: 0,
  unlocked: Math.min(LEVELS.length, Math.max(1, store.get('unlocked', 1))),
  best: store.get('best', 0),
  score: 0,
  found: new Set(),
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  timeLeft: 0,
  streak: 0,
  stars: [0, 0, 0, 0],
  message: '',
  messageUntil: 0,
  hintDiff: null,
  hintUntil: 0,
  missMarks: [],
  foundAt: new Map(),
  cross: { x: PANEL_W / 2, y: PANEL_H / 2 },
  showCross: false,
  shake: 0,
  lastBonus: 0,
  mouse: { x: -99, y: -99 },
  buttons: [],
  now: 0,
};

function announce(text) { if (statusEl) statusEl.textContent = text; }
function level() { return LEVELS[game.level]; }
function remaining() { return level().diffs.length - game.found.size; }

function startLevel(i, keepScore) {
  game.level = i;
  if (!keepScore) { game.score = 0; game.stars = [0, 0, 0, 0]; }
  game.found = new Set();
  game.foundAt = new Map();
  game.mistakes = 0;
  game.hintsLeft = 3;
  game.hintsUsed = 0;
  game.streak = 0;
  game.timeLeft = level().time;
  game.hintDiff = null;
  game.missMarks = [];
  game.cross = { x: PANEL_W / 2, y: PANEL_H / 2 };
  game.state = 'play';
  say(`${level().name} — find ${level().diffs.length} differences.`);
  announce(`${level().name}. Find ${level().diffs.length} differences.`);
}
function say(text, secs) {
  game.message = text;
  game.messageUntil = game.now + (secs || 3.2) * 1000;
}

function attempt(x, y, panel) {
  if (game.state !== 'play') return;
  const diffs = level().diffs;
  let hit = -1, bestDist = Infinity;
  diffs.forEach((d, i) => {
    if (game.found.has(i)) return;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist <= Math.max(d.r, 34) && dist < bestDist) { hit = i; bestDist = dist; }
  });
  if (hit >= 0) {
    game.found.add(hit);
    game.foundAt.set(hit, game.now);
    game.streak++;
    const gained = 150 + Math.min(100, (game.streak - 1) * 25);
    game.score += gained;
    if (game.hintDiff === hit) game.hintDiff = null;
    sfx.found();
    say(`✓ ${diffs[hit].label}  +${gained}   ·   ${remaining()} to go`);
    announce(`Found. ${remaining()} differences remain.`);
    if (remaining() === 0) finishLevel();
  } else {
    game.mistakes++;
    game.streak = 0;
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.shake = 7;
    game.missMarks.push({ x, y, panel, until: game.now + 900 });
    sfx.miss();
    say('✗ Not a difference — 5 seconds gone.');
    announce('That is not a difference. Five seconds deducted.');
    if (game.timeLeft <= 0) gameOver();
  }
}

function useHint() {
  if (game.state !== 'play' || game.hintsLeft <= 0) return;
  const open = level().diffs.map((d, i) => i).filter((i) => !game.found.has(i));
  if (!open.length) return;
  game.hintsLeft--;
  game.hintsUsed++;
  game.score = Math.max(0, game.score - 50);
  game.hintDiff = open[Math.floor(Math.random() * open.length)];
  game.hintUntil = game.now + 2600;
  sfx.hint();
  say('💡 Watch the pulsing ring…  (−50)');
}

function finishLevel() {
  game.lastBonus = Math.round(game.timeLeft) * 10 + (game.mistakes === 0 ? 300 : 0);
  game.score += game.lastBonus;
  const stars = 1 + (game.mistakes <= 2 ? 1 : 0) + (game.mistakes === 0 && game.hintsUsed === 0 ? 1 : 0);
  game.stars[game.level] = Math.max(game.stars[game.level], stars);
  game.unlocked = Math.min(LEVELS.length, Math.max(game.unlocked, game.level + 2));
  store.set('unlocked', game.unlocked);
  sfx.win();
  game.state = game.level === LEVELS.length - 1 ? 'complete' : 'levelwin';
  if (game.state === 'complete' && game.score > game.best) {
    game.best = game.score; store.set('best', game.best);
  }
  announce(game.state === 'complete' ? 'All four pictures solved.' : 'Level complete.');
}
function gameOver() {
  game.state = 'gameover';
  sfx.lose();
  announce('Time up.');
}

/* ------------------------------------------------------------- drawing */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, font, color, align) {
  ctx.font = font; ctx.fillStyle = color;
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function background() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241b38'); g.addColorStop(0.6, '#1a1429'); g.addColorStop(1, '#120e1e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,235,200,.14)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.beginPath(); ctx.arc(x, y, i % 5 ? 1.3 : 2.2, 0, Math.PI * 2); ctx.fill();
  }
}
function button(x, y, w, h, label, action, opts) {
  const o = opts || {};
  const hover = game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  game.buttons.push({ x, y, w, h, action, disabled: o.disabled });
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = o.disabled ? 'rgba(255,255,255,.08)'
    : o.primary ? (hover ? '#ffc94d' : '#f2a81d')
    : (hover ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.12)');
  ctx.fill();
  if (!o.primary) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5; ctx.stroke(); }
  text(label, x + w / 2, y + h / 2 + 1, o.font || '700 19px system-ui, sans-serif',
    o.disabled ? 'rgba(255,255,255,.35)' : o.primary ? '#33200a' : '#f6ead2', 'center');
}

function drawPanel(panel) {
  const x = PANEL_X[panel];
  const shakeX = game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  // frame + shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 10;
  rr(x - 6, PANEL_Y - 6, PANEL_W + 12, PANEL_H + 12, 18);
  ctx.fillStyle = '#f6ead2'; ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x + shakeX, PANEL_Y);
  rr(0, 0, PANEL_W, PANEL_H, 12); ctx.clip();
  level().draw(ctx, panel === 1);
  // hint pulse on both panels
  if (game.hintDiff !== null && game.now < game.hintUntil) {
    const d = level().diffs[game.hintDiff];
    const t = (game.now % 700) / 700;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (0.55 + t * 0.65), 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,180,40,${1 - t})`; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.55, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffb428'; ctx.lineWidth = 3.5; ctx.stroke();
  }
  // found markers on both panels
  for (const i of game.found) {
    const d = level().diffs[i];
    const age = Math.min(1, (game.now - (game.foundAt.get(i) || 0)) / 320);
    const r = d.r * (0.72 + 0.28 * age) + (age < 1 ? (1 - age) * 16 : 0);
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#2ecc71'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.8; ctx.stroke();
    const bx = d.x + r * 0.72, by = d.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#27ae60'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  // miss marks
  for (const m of game.missMarks) {
    if (m.panel !== panel || game.now > m.until) continue;
    const a = (m.until - game.now) / 900;
    ctx.strokeStyle = `rgba(231,60,60,${a})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13); ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13); ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
  }
  // keyboard magnifier on the right panel
  if (panel === 1 && game.showCross && game.state === 'play') {
    const { x: cx, y: cy } = game.cross;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(40,25,5,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy); ctx.lineTo(cx - 14, cy);
    ctx.moveTo(cx + 14, cy); ctx.lineTo(cx + 42, cy);
    ctx.moveTo(cx, cy - 42); ctx.lineTo(cx, cy - 14);
    ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy + 42);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fillStyle = '#ffd94d'; ctx.fill();
  }
  ctx.restore();
  // panel caption
  rr(x + 14, PANEL_Y + 12, panel === 0 ? 118 : 132, 30, 15);
  ctx.fillStyle = 'rgba(24,16,38,.78)'; ctx.fill();
  text(panel === 0 ? '● ORIGINAL' : '● CHANGED?', x + 28, PANEL_Y + 28,
    '700 15px system-ui, sans-serif', panel === 0 ? '#aee2f5' : '#ffd94d');
}

function drawHud() {
  const lv = level();
  text(`LEVEL ${game.level + 1} / ${LEVELS.length}`, 36, 34, '700 15px system-ui, sans-serif', '#c9b8e8');
  text(lv.name, 36, 68, '700 34px Georgia, serif', '#fdf6e3');
  // remaining counter — the heart of the HUD
  rr(452, 22, 376, 84, 18);
  ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(`${game.found.size} / ${lv.diffs.length} found`, 640, 50, '700 30px system-ui, sans-serif', '#fdf6e3', 'center');
  text(remaining() === 1 ? '1 difference remaining' : `${remaining()} differences remaining`,
    640, 84, '600 17px system-ui, sans-serif', '#ffd94d', 'center');
  // timer
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  const danger = game.timeLeft <= 20 && game.state === 'play';
  text(`⏱ ${mm}:${ss}`, 862, 44, '700 30px system-ui, sans-serif', danger ? '#ff6b6b' : '#fdf6e3');
  rr(862, 66, 180, 12, 6); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
  const frac = Math.max(0, Math.min(1, game.timeLeft / lv.time));
  if (frac > 0) { rr(862, 66, Math.max(12, 180 * frac), 12, 6); ctx.fillStyle = danger ? '#ff6b6b' : '#2ecc71'; ctx.fill(); }
  text(`Score ${game.score.toLocaleString('en-US')}`, 862, 98, '700 18px system-ui, sans-serif', '#c9b8e8');
  text(`✗ ${game.mistakes}`, 1010, 98, '700 18px system-ui, sans-serif', game.mistakes ? '#ff9d9d' : '#c9b8e8');
  button(1062, 26, 86, 40, `💡 ${game.hintsLeft}`, useHint, { disabled: game.hintsLeft <= 0 || game.state !== 'play' });
  button(1158, 26, 40, 40, game.state === 'pause' ? '▶' : '❚❚', togglePause);
  button(1206, 26, 40, 40, isMuted() ? '🔇' : '🔊', () => { setMuted(!isMuted()); });
  // centre divider
  text('≠', 640, PANEL_Y + PANEL_H / 2, '700 44px Georgia, serif', 'rgba(255,217,77,.85)', 'center');
  // bottom strip: progress dots + message + controls
  const total = lv.diffs.length;
  for (let i = 0; i < total; i++) {
    const x = 640 - (total - 1) * 19 + i * 38;
    ctx.beginPath(); ctx.arc(x, 626, 11, 0, Math.PI * 2);
    ctx.fillStyle = game.found.has(i) ? '#2ecc71' : 'rgba(255,255,255,.16)'; ctx.fill();
    if (game.found.has(i)) text('✓', x, 627, '700 13px system-ui, sans-serif', '#fff', 'center');
  }
  if (game.now < game.messageUntil)
    text(game.message, 640, 660, '600 20px system-ui, sans-serif', '#fdf6e3', 'center');
  text('Click either picture  ·  ←↑↓→ + Enter  ·  H hint  ·  P pause  ·  R restart  ·  M mute',
    640, 694, '500 15px system-ui, sans-serif', 'rgba(230,220,250,.55)', 'center');
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(14,10,24,.72)'; ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  rr(x, y, w, h, 26); ctx.fillStyle = '#2b2144'; ctx.fill();
  ctx.restore();
  rr(x, y, w, h, 26); ctx.strokeStyle = 'rgba(255,217,77,.45)'; ctx.lineWidth = 2; ctx.stroke();
  return { x, y };
}
function starRow(cx, cy, earned, size) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5;
      const r = k % 2 ? size * 0.46 : size;
      const px = x + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < earned ? '#ffd94d' : 'rgba(255,255,255,.16)'; ctx.fill();
  }
}

function drawTitle() {
  text('SPOT DIFFERENCE', 640, 92, '700 76px Georgia, serif', '#fdf6e3', 'center');
  text('A T E L I E R', 640, 152, '700 34px Georgia, serif', '#ffd94d', 'center');
  text('Two pictures. A handful of quiet changes. Click every one before the clock runs out.',
    640, 196, '500 20px system-ui, sans-serif', '#d9cdf2', 'center');
  // level cards with live mini renders of each scene
  LEVELS.forEach((lv, i) => {
    const x = 66 + i * 298, y = 232, w = 272, h = 268;
    const locked = i >= game.unlocked;
    const hover = game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
    game.buttons.push({ x, y, w, h, action: () => { if (!locked) { sfx.click(); startLevel(i); } }, disabled: locked });
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = hover && !locked ? 30 : 16; ctx.shadowOffsetY = 8;
    rr(x, y, w, h, 18); ctx.fillStyle = '#f6ead2'; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x + 10, y + 10);
    ctx.scale((w - 20) / PANEL_W, 178 / PANEL_H);
    rr(0, 0, PANEL_W, PANEL_H, 16); ctx.clip();
    lv.draw(ctx, false);
    if (locked) { ctx.fillStyle = 'rgba(24,16,38,.55)'; ctx.fillRect(0, 0, PANEL_W, PANEL_H); }
    ctx.restore();
    text(`${i + 1}. ${lv.name}`, x + 18, y + 212, '700 21px Georgia, serif', '#33241a');
    text(locked ? '🔒 Finish the previous picture' : `${lv.diffs.length} differences · ${Math.floor(lv.time / 60)}:${String(lv.time % 60).padStart(2, '0')}`,
      x + 18, y + 242, '600 15.5px system-ui, sans-serif', locked ? '#9a8a7a' : '#7a5c3a');
    if (game.stars[i]) starRow(x + w - 52, y + 242, game.stars[i], 10);
  });
  button(490, 534, 300, 60, '▶  START  —  LEVEL 1', () => { sfx.click(); startLevel(0); }, { primary: true, font: '700 22px system-ui, sans-serif' });
  text('Mouse: click a difference in either picture   ·   Keyboard: arrows move the magnifier, Enter marks   ·   H hint · P pause · M mute',
    640, 634, '500 16.5px system-ui, sans-serif', 'rgba(230,220,250,.75)', 'center');
  text(game.best ? `Best full run: ${game.best.toLocaleString('en-US')} points` : 'Wrong clicks cost 5 seconds. Hints cost 50 points. A flawless picture earns a 300-point bonus.',
    640, 668, '500 16.5px system-ui, sans-serif', 'rgba(255,217,77,.8)', 'center');
}

function drawEndCards() {
  if (game.state === 'pause') {
    const { x, y } = overlayCard(460, 330);
    text('Paused', 640, y + 66, '700 46px Georgia, serif', '#fdf6e3', 'center');
    text(`${level().name} · ${remaining()} still hiding`, 640, y + 112, '500 18px system-ui, sans-serif', '#d9cdf2', 'center');
    button(x + 80, y + 148, 300, 54, '▶  RESUME', togglePause, { primary: true });
    button(x + 80, y + 216, 144, 48, '↻ Restart', () => startLevel(game.level, true));
    button(x + 236, y + 216, 144, 48, '⌂ Title', () => { game.state = 'title'; });
  } else if (game.state === 'levelwin') {
    const { x, y } = overlayCard(560, 410);
    text('Picture Solved!', 640, y + 62, '700 48px Georgia, serif', '#fdf6e3', 'center');
    starRow(640, y + 124, game.stars[game.level], 26);
    text(`${level().name} — all ${level().diffs.length} differences found`, 640, y + 172, '500 19px system-ui, sans-serif', '#d9cdf2', 'center');
    text(`Time bonus +${game.lastBonus.toLocaleString('en-US')}   ·   Mistakes ${game.mistakes}   ·   Hints ${game.hintsUsed}`,
      640, y + 206, '600 18px system-ui, sans-serif', '#ffd94d', 'center');
    text(`Score ${game.score.toLocaleString('en-US')}`, 640, y + 244, '700 30px system-ui, sans-serif', '#fdf6e3', 'center');
    button(x + 110, y + 278, 340, 58, `▶  NEXT: ${LEVELS[game.level + 1].name.toUpperCase()}`,
      () => { sfx.click(); startLevel(game.level + 1, true); }, { primary: true, font: '700 19px system-ui, sans-serif' });
    button(x + 190, y + 348, 180, 44, '⌂ Title', () => { game.state = 'title'; });
  } else if (game.state === 'gameover') {
    const { x, y } = overlayCard(560, 380);
    text("Time's Up", 640, y + 66, '700 52px Georgia, serif', '#ff9d9d', 'center');
    text(`${remaining()} ${remaining() === 1 ? 'difference was' : 'differences were'} still hiding in ${level().name}.`,
      640, y + 122, '500 19px system-ui, sans-serif', '#d9cdf2', 'center');
    text(`Found ${game.found.size} / ${level().diffs.length}   ·   Score ${game.score.toLocaleString('en-US')}`,
      640, y + 162, '700 22px system-ui, sans-serif', '#fdf6e3', 'center');
    button(x + 110, y + 204, 340, 58, '↻  TRY THIS PICTURE AGAIN',
      () => { sfx.click(); startLevel(game.level, game.level > 0); }, { primary: true, font: '700 19px system-ui, sans-serif' });
    button(x + 190, y + 278, 180, 44, '⌂ Title', () => { game.state = 'title'; });
  } else if (game.state === 'complete') {
    const { x, y } = overlayCard(620, 440);
    text('🏆 Master of the Atelier', 640, y + 64, '700 44px Georgia, serif', '#ffd94d', 'center');
    text('All four pictures solved — every quiet change caught.', 640, y + 112, '500 19px system-ui, sans-serif', '#d9cdf2', 'center');
    LEVELS.forEach((lv, i) => {
      text(lv.name, x + 90, y + 158 + i * 38, '600 18px system-ui, sans-serif', '#fdf6e3');
      starRow(x + 470, y + 158 + i * 38, game.stars[i], 13);
    });
    text(`Final score ${game.score.toLocaleString('en-US')}`, 640, y + 330, '700 32px system-ui, sans-serif', '#fdf6e3', 'center');
    button(x + 90, y + 362, 210, 52, '↻ Play Again', () => { sfx.click(); startLevel(0); }, { primary: true });
    button(x + 320, y + 362, 210, 52, '⌂ Title', () => { game.state = 'title'; });
  }
}

function togglePause() {
  if (game.state === 'play') { game.state = 'pause'; sfx.click(); }
  else if (game.state === 'pause') { game.state = 'play'; sfx.click(); }
}

function render() {
  game.buttons = [];
  background();
  if (game.state === 'title') { drawTitle(); return; }
  drawHud();
  drawPanel(0);
  drawPanel(1);
  drawEndCards();
}

/* --------------------------------------------------------------- input */
function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
  return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
}
canvas.addEventListener('pointermove', (e) => { game.mouse = toLogical(e); });
canvas.addEventListener('pointerdown', (e) => {
  const p = toLogical(e);
  game.mouse = p;
  for (let i = game.buttons.length - 1; i >= 0; i--) {
    const b = game.buttons[i];
    if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action(); return;
    }
  }
  if (game.state !== 'play') return;
  for (let panel = 0; panel < 2; panel++) {
    const x = p.x - PANEL_X[panel], y = p.y - PANEL_Y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) {
      game.cross = { x, y };
      attempt(x, y, panel);
      return;
    }
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (game.state === 'title') {
    if (k === 'enter' || k === ' ') startLevel(0);
    const n = parseInt(k, 10);
    if (n >= 1 && n <= LEVELS.length && n <= game.unlocked) startLevel(n - 1);
    return;
  }
  if (k === 'p' || k === 'escape') { togglePause(); return; }
  if (game.state === 'levelwin' && (k === 'enter' || k === ' ')) { startLevel(game.level + 1, true); return; }
  if (game.state === 'gameover' && (k === 'enter' || k === 'r')) { startLevel(game.level, game.level > 0); return; }
  if (game.state === 'complete' && (k === 'enter' || k === 'r')) { startLevel(0); return; }
  if (game.state !== 'play') return;
  const step = e.shiftKey ? 42 : 16;
  const move = (dx, dy) => {
    game.showCross = true;
    game.cross.x = Math.max(8, Math.min(PANEL_W - 8, game.cross.x + dx));
    game.cross.y = Math.max(8, Math.min(PANEL_H - 8, game.cross.y + dy));
  };
  if (k === 'arrowleft' || k === 'a') move(-step, 0);
  else if (k === 'arrowright' || k === 'd') move(step, 0);
  else if (k === 'arrowup' || k === 'w') move(0, -step);
  else if (k === 'arrowdown' || k === 's') move(0, step);
  else if (k === 'enter' || k === ' ') attempt(game.cross.x, game.cross.y, 1);
  else if (k === 'h') useHint();
  else if (k === 'r') startLevel(game.level, true);
});

/* ------------------------------------------------------------ shot mode */
function setupShot() {
  game.unlocked = LEVELS.length;
  if (shot === 'start' || shot === 'title') {
    game.stars = [3, 2, 0, 0]; game.best = 4850; game.state = 'title';
  } else if (shot === 'play') {
    startLevel(0);
    [0, 2, 4].forEach((i, n) => { game.found.add(i); game.foundAt.set(i, -1000 - n); });
    game.score = 1250; game.mistakes = 1; game.timeLeft = 97; game.hintsLeft = 2;
    say('✓ The clock tells a new time  +175   ·   4 to go', 999);
  } else if (shot === 'harbor') {
    startLevel(2, true);
    [0, 2, 4, 6].forEach((i, n) => { game.found.add(i); game.foundAt.set(i, -1000 - n); });
    game.score = 3400; game.mistakes = 0; game.timeLeft = 118;
    say('✓ The lighthouse stripes changed  +200   ·   4 to go', 999);
  } else if (shot === 'cafe') {
    startLevel(3, true);
    [1, 3, 4].forEach((i, n) => { game.found.add(i); game.foundAt.set(i, -1000 - n); });
    game.score = 4650; game.mistakes = 2; game.timeLeft = 84;
    say('✓ The cherry is gone  +175   ·   5 to go', 999);
  } else if (shot === 'end') {
    startLevel(3, true);
    level().diffs.forEach((d, i) => { game.found.add(i); game.foundAt.set(i, -1000 - i); });
    game.score = 5920; game.stars = [3, 3, 2, 3]; game.timeLeft = 61;
    game.state = 'complete';
  }
}
if (shotMode) setupShot();

/* ---------------------------------------------------------------- loop */
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let lastTickSecond = -1;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  game.now = t;
  if (game.state === 'play' && !shotMode) {
    game.timeLeft -= dt;
    const secs = Math.ceil(game.timeLeft);
    if (secs <= 10 && secs !== lastTickSecond && secs > 0) { lastTickSecond = secs; sfx.tick(); }
    if (game.timeLeft <= 0) { game.timeLeft = 0; gameOver(); }
  }
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 26);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120e1e'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
