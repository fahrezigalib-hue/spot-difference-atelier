// Procedurally painted scenes. Every scene is drawn twice per frame: once as the
// original (alt=false) and once with its differences applied (alt=true). A difference
// is therefore never a pasted sticker — it is the same brushwork with one choice flipped,
// which keeps the two panels honestly near-identical. Coordinates are panel-local,
// 560 x 460, and each level's diff list points at the flipped element.

export const PANEL_W = 560;
export const PANEL_H = 460;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = 'round'; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [t, col] of stops) g.addColorStop(t, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function star(c, x, y, r, fill) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function flower(c, x, y, petal, centre, s) {
  s = s || 1;
  line(c, x, y + 6 * s, x, y + 26 * s, '#3e7d44', 3 * s);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(c, x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8 * s, 7 * s, 5 * s, petal);
  }
  circ(c, x, y, 5 * s, centre);
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 34 * s, 17 * s, fill);
  ell(c, x - 24 * s, y + 5 * s, 24 * s, 13 * s, fill);
  ell(c, x + 26 * s, y + 5 * s, 26 * s, 14 * s, fill);
  ell(c, x + 2 * s, y - 11 * s, 24 * s, 15 * s, fill);
}
function cat(c, x, y, body, stripe) {
  ell(c, x, y, 34, 20, body);                       // curled body
  circ(c, x - 26, y - 12, 17, body);                // head
  poly(c, [[x - 40, y - 22], [x - 36, y - 38], [x - 26, y - 26]], body);
  poly(c, [[x - 20, y - 27], [x - 12, y - 40], [x - 8, y - 24]], body);
  c.beginPath(); c.arc(x + 30, y - 4, 16, -0.4, 2.2); // tail curl
  c.strokeStyle = stripe; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
  line(c, x - 34, y - 12, x - 28, y - 12, '#33302e', 2.5); // closed eye
  line(c, x - 20, y - 12, x - 14, y - 12, '#33302e', 2.5);
  circ(c, x - 24, y - 5, 2.6, '#d96a7b');           // nose
  for (let i = 0; i < 3; i++) line(c, x - 2 + i * 13, y - 17, x - 6 + i * 13, y - 4, stripe, 4);
}

/* ------------------------------------------------------------------ room */
function drawRoom(c, alt) {
  grad(c, 0, 0, PANEL_W, 345, [[0, '#f3dfC4'.toLowerCase()], [1, '#e8c9a3']]);
  // wallpaper dots
  c.fillStyle = 'rgba(190,140,90,.18)';
  for (let x = 18; x < PANEL_W; x += 42) for (let y = 16; y < 335; y += 42) circ(c, x, y, 3, c.fillStyle);
  // floor
  grad(c, 0, 345, PANEL_W, 115, [[0, '#a9713f'], [1, '#7d4f27']]);
  for (let i = 0; i < 6; i++) line(c, 0, 362 + i * 18, PANEL_W, 362 + i * 18, 'rgba(60,35,15,.35)', 2);
  for (let i = 0; i < 8; i++) line(c, i * 78 + 20, 345, i * 78 - 14, 460, 'rgba(60,35,15,.25)', 2);
  line(c, 0, 345, PANEL_W, 345, '#8a5a30', 5);

  // window with night sky (diff 1: moon becomes a bright star)
  rr(c, 38, 36, 158, 182, 10); c.fillStyle = '#6b4a2f'; c.fill();
  rr(c, 48, 46, 138, 162, 6); c.save(); c.clip();
  grad(c, 48, 46, 138, 162, [[0, '#1d2a52'], [1, '#3d4a7d']]);
  const stars = [[66, 70], [92, 58], [120, 128], [70, 150], [160, 140], [98, 96], [168, 66]];
  for (const [sx, sy] of stars) star(c, sx, sy, 4, '#ffe9a8');
  if (!alt) { circ(c, 145, 84, 21, '#f7e7b0'); circ(c, 155, 76, 18, '#26335e'); }
  else star(c, 145, 84, 22, '#ffd94d');
  ell(c, 90, 205, 80, 26, '#2c3a66'); ell(c, 170, 212, 70, 24, '#232f55');
  c.restore();
  line(c, 117, 46, 117, 208, '#6b4a2f', 7); line(c, 48, 127, 186, 127, '#6b4a2f', 7);
  // curtains
  for (const cx of [38, 168]) {
    poly(c, [[cx, 30], [cx + 30, 30], [cx + 24, 150], [cx + 14, 196], [cx + 2, 150]], '#b84a5e');
    line(c, cx + 9, 36, cx + 10, 160, 'rgba(90,20,35,.45)', 4);
    line(c, cx + 20, 36, cx + 18, 150, 'rgba(90,20,35,.45)', 4);
  }
  rr(c, 30, 24, 174, 12, 6); c.fillStyle = '#54381f'; c.fill();

  // framed picture (diff 2: sun becomes a cloud)
  rr(c, 246, 44, 132, 112, 6); c.fillStyle = '#54381f'; c.fill();
  rr(c, 254, 52, 116, 96, 4); c.save(); c.clip();
  grad(c, 254, 52, 116, 96, [[0, '#aee2f5'], [1, '#e8f7e2']]);
  if (!alt) { circ(c, 312, 88, 17, '#ffcf3f'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; line(c, 312 + Math.cos(a) * 22, 88 + Math.sin(a) * 22, 312 + Math.cos(a) * 29, 88 + Math.sin(a) * 29, '#f2a81d', 3); } }
  else cloud(c, 312, 88, 0.85, '#ffffff');
  ell(c, 282, 150, 62, 30, '#69b46a'); ell(c, 348, 154, 58, 32, '#4c9455');
  poly(c, [[292, 132], [306, 108], [320, 132]], '#2f7a45');
  circ(c, 272, 122, 4, '#e4572e'); circ(c, 344, 128, 4, '#e4572e');
  c.restore();

  // wall clock (diff 3: the time changes)
  circ(c, 458, 96, 44, '#54381f'); circ(c, 458, 96, 38, '#fdf6e3');
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    circ(c, 458 + Math.cos(a) * 31, 96 + Math.sin(a) * 31, i % 3 ? 2 : 3.4, '#54381f');
  }
  const hourA = alt ? (4.66 / 12) * Math.PI * 2 : (10.17 / 12) * Math.PI * 2;
  const minA = alt ? (40 / 60) * Math.PI * 2 : (10 / 60) * Math.PI * 2;
  line(c, 458, 96, 458 + Math.sin(hourA) * 20, 96 - Math.cos(hourA) * 20, '#33302e', 6);
  line(c, 458, 96, 458 + Math.sin(minA) * 29, 96 - Math.cos(minA) * 29, '#33302e', 4);
  circ(c, 458, 96, 4.5, '#c0392b');

  // bookshelf (diff 6: one spine changes colour)
  rr(c, 232, 222, 158, 10, 3); c.fillStyle = '#6b4a2f'; c.fill();
  const spines = ['#c0392b', '#2e6da4', '#27ae60', '#8e44ad', '#e67e22', '#16a085', '#d4ac0d'];
  spines.forEach((col, i) => {
    const h = 34 + ((i * 7) % 9);
    rr(c, 240 + i * 20, 222 - h, 16, h, 2);
    c.fillStyle = (alt && i === 2) ? '#e84393' : col; c.fill();
    line(c, 243 + i * 20, 222 - h + 7, 253 + i * 20, 222 - h + 7, 'rgba(255,255,255,.7)', 2.5);
  });
  circ(c, 382, 204, 11, '#7fb3d5'); ell(c, 382, 190, 5, 9, '#4c9455'); // tiny vase plant

  // rug
  ell(c, 282, 428, 185, 30, '#a63d50');
  ell(c, 282, 428, 150, 22, '#c95d72');
  ell(c, 282, 428, 108, 15, '#e8a2ae');
  ell(c, 282, 428, 58, 9, '#f6d7db');

  // sofa
  rr(c, 150, 292, 268, 78, 20); c.fillStyle = '#3f7d8c'; c.fill();
  rr(c, 138, 322, 42, 74, 16); c.fillStyle = '#356a78'; c.fill();
  rr(c, 388, 322, 42, 74, 16); c.fillStyle = '#356a78'; c.fill();
  rr(c, 176, 348, 104, 40, 12); c.fillStyle = '#4b8d9c'; c.fill();
  rr(c, 288, 348, 104, 40, 12); c.fillStyle = '#4b8d9c'; c.fill();
  rr(c, 192, 306, 44, 44, 10); c.fillStyle = '#f2c14e'; c.fill();   // cushion
  star(c, 214, 328, 11, '#e4572e');
  rr(c, 168, 398, 14, 22, 3); c.fillStyle = '#54381f'; c.fill();
  rr(c, 386, 398, 14, 22, 3); c.fillStyle = '#54381f'; c.fill();
  // cat asleep on the sofa (diff 5: ginger becomes grey)
  cat(c, 338, 336, alt ? '#9aa3ad' : '#e8913a', alt ? '#6e777f' : '#c46a1e');
  // open book beside the cat
  poly(c, [[252, 356], [282, 348], [282, 368], [252, 374]], '#fdf6e3');
  poly(c, [[312, 356], [282, 348], [282, 368], [312, 374]], '#f3e9cf');
  line(c, 258, 358, 276, 353, '#b8a888', 2); line(c, 288, 353, 306, 358, '#b8a888', 2);

  // floor lamp (diff 4: shade colour)
  line(c, 500, 252, 500, 408, '#54381f', 6);
  ell(c, 500, 412, 30, 8, '#54381f');
  const glow = c.createRadialGradient(500, 218, 6, 500, 218, 95);
  glow.addColorStop(0, alt ? 'rgba(80,220,205,.35)' : 'rgba(255,205,90,.45)');
  glow.addColorStop(1, 'rgba(255,205,90,0)');
  c.fillStyle = glow; c.fillRect(400, 118, 160, 200);
  poly(c, [[474, 252], [526, 252], [514, 192], [486, 192]], alt ? '#1abc9c' : '#f2a81d');
  line(c, 474, 252, 526, 252, alt ? '#148f77' : '#c47f10', 5);

  // potted plant (diff 7: blossom colour)
  poly(c, [[46, 372], [100, 372], [92, 420], [54, 420]], '#c65b39');
  rr(c, 42, 360, 62, 16, 5); c.fillStyle = '#a84a2d'; c.fill();
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42;
    ell(c, 73 + Math.cos(a) * 34, 348 + Math.sin(a) * 34, 20, 9, i % 2 ? '#3e7d44' : '#4c9455');
  }
  flower(c, 52, 300, alt ? '#f7dc2f' : '#f28bb4', '#fff3b0', 0.95);
  flower(c, 82, 286, alt ? '#f7dc2f' : '#f28bb4', '#fff3b0', 1.1);
  flower(c, 100, 314, alt ? '#f7dc2f' : '#e56aa0', '#fff3b0', 0.85);

  // side table + mug
  ell(c, 116, 352, 34, 9, '#6b4a2f');
  line(c, 116, 356, 116, 404, '#54381f', 7); ell(c, 116, 406, 22, 6, '#54381f');
  rr(c, 102, 326, 26, 24, 5); c.fillStyle = '#e4572e'; c.fill();
  c.beginPath(); c.arc(132, 338, 8, -1.2, 1.2); c.strokeStyle = '#e4572e'; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(110, 318); c.quadraticCurveTo(104, 306, 112, 296);
  c.strokeStyle = 'rgba(120,110,100,.65)'; c.lineWidth = 3; c.stroke();
}

/* ---------------------------------------------------------------- garden */
function drawGarden(c, alt) {
  grad(c, 0, 0, PANEL_W, 300, [[0, '#8fd3f4'], [1, '#dff5e1']]);
  // sun (diff 1: a cloud slides over it)
  const sg = c.createRadialGradient(472, 66, 8, 472, 66, 90);
  sg.addColorStop(0, 'rgba(255,220,90,.85)'); sg.addColorStop(1, 'rgba(255,220,90,0)');
  c.fillStyle = sg; c.fillRect(372, 0, 188, 166);
  circ(c, 472, 66, 30, '#ffd94d'); circ(c, 472, 66, 24, '#ffe680');
  cloud(c, 120, 62, 1, 'rgba(255,255,255,.95)');
  cloud(c, 300, 44, 0.75, 'rgba(255,255,255,.9)');
  if (alt) cloud(c, 466, 76, 1.05, '#ffffff');
  // distant hills + cottage
  ell(c, 90, 302, 210, 78, '#8fce7e'); ell(c, 470, 308, 220, 86, '#7cc46e');
  rr(c, 404, 196, 84, 62, 4); c.fillStyle = '#fdf0d5'; c.fill();
  poly(c, [[396, 198], [446, 162], [496, 198]], '#b84a3a');
  rr(c, 434, 222, 24, 36, 3); c.fillStyle = '#6b4a2f'; c.fill();
  rr(c, 412, 210, 18, 18, 3); c.fillStyle = '#aee2f5'; c.fill();
  rr(c, 464, 210, 18, 18, 3); c.fillStyle = '#aee2f5'; c.fill();
  rr(c, 466, 168, 14, 26, 2); c.fillStyle = '#9c6b4f'; c.fill();

  grad(c, 0, 292, PANEL_W, 168, [[0, '#69b46a'], [1, '#3e7d44']]);
  // stepping-stone path
  for (let i = 0; i < 5; i++) ell(c, 282 + (i % 2 ? 14 : -14), 318 + i * 32, 34 - i * 2, 11, '#d9cfb8');

  // apple tree (diff 2: apples ripen green)
  poly(c, [[118, 330], [136, 330], [130, 218], [124, 218]], '#6b4a2f');
  line(c, 127, 250, 88, 205, '#6b4a2f', 11); line(c, 127, 238, 168, 196, '#6b4a2f', 11);
  for (const [x, y, r] of [[128, 140, 66], [76, 176, 44], [182, 172, 46], [128, 196, 50]])
    circ(c, x, y, r, '#3f9142');
  for (const [x, y, r] of [[104, 118, 40], [158, 128, 38], [128, 168, 42]])
    circ(c, x, y, r, '#55ab58');
  const apples = [[88, 150], [130, 108], [168, 146], [112, 188], [156, 196], [70, 196], [190, 182]];
  for (const [x, y] of apples) { circ(c, x, y, 9, alt ? '#b8d94e' : '#e23b3b'); ell(c, x + 3, y - 9, 6, 3.4, '#2f7a45'); }

  // picket fence
  for (let x = 196; x < 560; x += 34) {
    poly(c, [[x, 262], [x + 11, 250], [x + 22, 262], [x + 22, 316], [x, 316]], '#fdf6e3');
    line(c, x + 11, 256, x + 11, 312, 'rgba(160,130,90,.4)', 2);
  }
  rr(c, 192, 278, 368, 9, 3); c.fillStyle = '#e9dcbc'; c.fill();
  rr(c, 192, 300, 368, 9, 3); c.fillStyle = '#e9dcbc'; c.fill();

  // bird on the fence (diff 3: plumage changes)
  const bird = alt ? '#e67e22' : '#3a86c8';
  ell(c, 330, 240, 19, 14, bird);
  circ(c, 346, 229, 10.5, bird);
  poly(c, [[355, 227], [367, 231], [355, 235]], '#f2a81d');
  circ(c, 349, 227, 2.6, '#22252a');
  ell(c, 326, 242, 11, 7, alt ? '#c75f10' : '#2c6aa5');
  poly(c, [[313, 244], [294, 254], [314, 252]], alt ? '#c75f10' : '#2c6aa5');
  line(c, 328, 253, 328, 262, '#8a6a3a', 2.5); line(c, 336, 253, 336, 262, '#8a6a3a', 2.5);

  // butterfly (diff 4: vanishes)
  if (!alt) {
    ell(c, 408, 172, 15, 10, '#9b59d0'); ell(c, 436, 172, 15, 10, '#9b59d0');
    ell(c, 410, 188, 12, 8, '#c39be0'); ell(c, 434, 188, 12, 8, '#c39be0');
    ell(c, 422, 180, 4.5, 14, '#3b2a4a');
    circ(c, 408, 170, 3.4, '#ffd94d'); circ(c, 436, 170, 3.4, '#ffd94d');
    line(c, 420, 168, 410, 156, '#3b2a4a', 2); line(c, 424, 168, 434, 156, '#3b2a4a', 2);
  }

  // flower beds (diff 7: tulip colour)
  ell(c, 168, 424, 128, 34, '#5d4028'); ell(c, 428, 430, 118, 32, '#5d4028');
  const tulip = alt ? '#f7b32b' : '#f28bb4';
  for (let i = 0; i < 7; i++) flower(c, 76 + i * 30, 398 + (i % 2) * 14, i % 3 ? tulip : '#e4572e', '#fff3b0', 1);
  for (let i = 0; i < 6; i++) flower(c, 352 + i * 30, 404 + (i % 2) * 13, i % 2 ? '#ffffff' : '#9b59d0', '#ffd94d', 0.95);
  // grass tufts
  c.strokeStyle = '#2f7a45'; c.lineWidth = 2.6; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 16 + ((i * 83) % 530), y = 322 + ((i * 37) % 120);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4, y - 11);
    c.moveTo(x + 4, y); c.lineTo(x + 6, y - 12); c.stroke();
  }
  // mushroom (diff 6: spots disappear)
  rr(c, 66, 384, 20, 30, 7); c.fillStyle = '#fdf0d5'; c.fill();
  c.beginPath(); c.arc(76, 386, 30, Math.PI, 0); c.closePath(); c.fillStyle = '#d94f3d'; c.fill();
  if (!alt) { circ(c, 60, 372, 5.5, '#fff'); circ(c, 84, 364, 6.5, '#fff'); circ(c, 94, 380, 4.5, '#fff'); }

  // watering can (diff 5: colour)
  const can = alt ? '#d94f3d' : '#1abc9c';
  rr(c, 462, 346, 56, 44, 9); c.fillStyle = can; c.fill();
  poly(c, [[462, 356], [428, 332], [420, 342], [462, 374]], can);
  circ(c, 424, 334, 9, alt ? '#b03a2a' : '#148f77');
  c.beginPath(); c.arc(490, 346, 22, Math.PI, 0); c.strokeStyle = can; c.lineWidth = 7; c.stroke();
  poly(c, [[518, 352], [538, 338], [538, 378], [518, 386]], can);
  for (let i = 0; i < 4; i++) circ(c, 414 - i * 3, 356 + i * 9, 2.6, '#7fd4f0');
}

/* ---------------------------------------------------------------- harbor */
function drawHarbor(c, alt) {
  grad(c, 0, 0, PANEL_W, 268, [[0, '#f7b267'], [0.55, '#f4845f'], [1, '#e56b6f']]);
  circ(c, 120, 196, 40, '#ffe3a3'); circ(c, 120, 196, 31, '#fff3c4'); // low sun
  // cloud (diff 8: shape thins out)
  cloud(c, 96, 66, alt ? 0.62 : 1.05, 'rgba(255,235,220,.95)');
  cloud(c, 318, 48, 0.8, 'rgba(255,225,205,.9)');
  // seagulls (diff 4: one flies away)
  const gull = (x, y, s) => {
    c.beginPath(); c.arc(x - 11 * s, y, 11 * s, Math.PI * 1.15, Math.PI * 1.95);
    c.arc(x + 11 * s, y, 11 * s, Math.PI * 1.05, Math.PI * 1.85);
    c.strokeStyle = '#4a3548'; c.lineWidth = 3 * s; c.lineCap = 'round'; c.stroke();
  };
  gull(316, 92, 1); gull(366, 72, 0.8);
  if (!alt) gull(346, 118, 0.9);
  // far headland
  ell(c, -30, 278, 190, 52, '#7a4a63'); ell(c, 560, 284, 150, 46, '#6d4059');
  // sea
  grad(c, 0, 262, PANEL_W, 198, [[0, '#2e7fa8'], [1, '#17456b']]);
  c.strokeStyle = 'rgba(255,220,170,.75)'; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < 7; i++) { const y = 278 + i * 15, w = 26 + i * 9; line(c, 120 - w / 2 + (i % 2) * 9, y, 120 + w / 2 + (i % 2) * 9, y, 'rgba(255,220,170,.7)', 4); }
  c.strokeStyle = 'rgba(190,230,250,.5)';
  for (let i = 0; i < 22; i++) {
    const x = 14 + ((i * 97) % 520), y = 282 + ((i * 53) % 160);
    c.beginPath(); c.arc(x, y, 13, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  }

  // sailboat (diff 1: sail stripes, diff 2: flag)
  line(c, 212, 96, 212, 300, '#5d4028', 6);
  poly(c, [[220, 108], [220, 272], [292, 272]], '#fdf6e3');
  if (!alt) { c.save(); poly(c, [[220, 108], [220, 272], [292, 272]]); c.clip();
    for (let i = 0; i < 4; i++) { c.fillStyle = '#e4572e'; c.fillRect(216, 140 + i * 38, 84, 17); } c.restore(); }
  poly(c, [[204, 128], [204, 272], [142, 272]], alt ? '#f2c14e' : '#fdf6e3');
  poly(c, [[212, 94], [246, 104], [212, 116]], alt ? '#3a86c8' : '#d94f3d');
  poly(c, [[140, 292], [296, 292], [272, 330], [164, 330]], '#8a4a2f');
  rr(c, 140, 284, 156, 13, 5); c.fillStyle = '#a85f3a'; c.fill();
  circ(c, 196, 310, 8, '#fdf6e3'); circ(c, 228, 310, 8, '#fdf6e3'); circ(c, 196, 310, 4, '#2e7fa8'); circ(c, 228, 310, 4, '#2e7fa8');
  ell(c, 218, 340, 86, 10, 'rgba(255,255,255,.28)');

  // lighthouse on rocks (diff 3: stripes + beam)
  ell(c, 478, 330, 86, 34, '#5b4a5e'); ell(c, 440, 344, 56, 26, '#4a3c4e'); ell(c, 520, 346, 52, 24, '#66536a');
  poly(c, [[452, 322], [462, 168], [494, 168], [504, 322]], '#fdf6e3');
  c.save(); poly(c, [[452, 322], [462, 168], [494, 168], [504, 322]]); c.clip();
  c.fillStyle = alt ? '#1abc9c' : '#d94f3d';
  c.fillRect(448, 196, 62, 30); c.fillRect(448, 256, 62, 30);
  c.restore();
  rr(c, 470, 282, 17, 32, 7); c.fillStyle = '#4a3548'; c.fill();
  rr(c, 452, 152, 52, 16, 4); c.fillStyle = '#4a3548'; c.fill();
  rr(c, 463, 122, 30, 32, 4); c.fillStyle = '#ffe680'; c.fill();
  line(c, 478, 122, 478, 154, '#4a3548', 4);
  poly(c, [[456, 124], [478, 100], [500, 124]], '#d94f3d');
  if (!alt) { poly(c, [[463, 132], [352, 96], [352, 150], [463, 146]], 'rgba(255,230,140,.34)'); }

  // buoy (diff 5: colour)
  ell(c, 92, 402, 30, 8, 'rgba(255,255,255,.3)');
  poly(c, [[72, 398], [112, 398], [102, 364], [82, 364]], alt ? '#f2c14e' : '#d94f3d');
  rr(c, 76, 378, 32, 9, 3); c.fillStyle = '#fdf6e3'; c.fill();
  line(c, 92, 364, 92, 344, '#4a3548', 5); circ(c, 92, 340, 7, alt ? '#d94f3d' : '#ffe680');

  // leaping fish (diff 7: gone)
  if (!alt) {
    c.save(); c.translate(322, 352); c.rotate(-0.5);
    ell(c, 0, 0, 26, 11, '#7fd4f0');
    poly(c, [[22, 0], [40, -13], [40, 13]], '#4aa8cc');
    circ(c, -15, -3, 3.2, '#173a52');
    poly(c, [[-2, -9], [8, -20], [12, -8]], '#4aa8cc');
    c.restore();
    for (let i = 0; i < 5; i++) circ(c, 300 + i * 11, 376 + (i % 2) * 6, 3, 'rgba(255,255,255,.85)');
  }

  // rowboat (diff 6: hull colour)
  ell(c, 404, 428, 72, 9, 'rgba(255,255,255,.25)');
  poly(c, [[336, 398], [472, 398], [446, 430], [362, 430]], alt ? '#3a86c8' : '#27ae60');
  rr(c, 336, 390, 136, 13, 5); c.fillStyle = '#8a5a30'; c.fill();
  rr(c, 382, 396, 44, 9, 3); c.fillStyle = '#a9713f'; c.fill();
  line(c, 430, 396, 478, 362, '#8a5a30', 6);
  ell(c, 484, 356, 14, 6, '#a9713f');
  circ(c, 368, 384, 13, '#fdf6e3'); circ(c, 368, 384, 13, null);
  c.beginPath(); c.arc(368, 384, 13, 0, Math.PI * 2); c.strokeStyle = '#d94f3d'; c.lineWidth = 6; c.stroke();
}

/* ------------------------------------------------------------------ café */
function drawCafe(c, alt) {
  grad(c, 0, 0, PANEL_W, 460, [[0, '#f9e3c0'], [1, '#f3cf9f']]);
  // neighbouring rooftops
  poly(c, [[0, 96], [70, 58], [140, 96]], '#b08968');
  poly(c, [[420, 96], [490, 54], [560, 96]], '#a67c5c');
  // facade
  rr(c, 52, 92, 456, 330, 8); c.fillStyle = '#f6ead2'; c.fill();
  c.fillStyle = 'rgba(180,140,95,.22)';
  for (let y = 112; y < 410; y += 26) c.fillRect(52, y, 456, 3);
  // sign board (diff 1: cup icon becomes a star)
  rr(c, 168, 34, 224, 62, 14); c.fillStyle = '#4a3548'; c.fill();
  rr(c, 176, 42, 208, 46, 10); c.strokeStyle = '#f2c14e'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#fdf6e3'; c.font = '700 34px Georgia, serif';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('CAFÉ', 238, 67);
  if (!alt) {
    rr(c, 196, 54, 30, 22, 5); c.fillStyle = '#f2c14e'; c.fill();
    c.beginPath(); c.arc(230, 65, 8, -1.2, 1.2); c.strokeStyle = '#f2c14e'; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.moveTo(206, 46); c.quadraticCurveTo(200, 38, 207, 32);
    c.strokeStyle = '#fdf6e3'; c.lineWidth = 3; c.stroke();
  } else star(c, 212, 64, 17, '#f2c14e');

  // awning (diff 2: one stripe recolours)
  for (let i = 0; i < 10; i++) {
    const x = 66 + i * 43;
    const col = i % 2 ? '#fdf6e3' : (alt && i === 2 ? '#1abc9c' : '#c0392b');
    poly(c, [[x, 128], [x + 43, 128], [x + 38, 172], [x + 5, 172]], col);
    c.beginPath(); c.arc(x + 21.5, 172, 16.5, 0, Math.PI); c.fillStyle = col; c.fill();
  }
  line(c, 62, 128, 498, 128, '#8a4a2f', 6);
  // string lights
  c.beginPath(); c.moveTo(60, 196); c.quadraticCurveTo(280, 232, 500, 196);
  c.strokeStyle = '#6b4a2f'; c.lineWidth = 2.5; c.stroke();
  const bulbCols = ['#ffd94d', '#f28bb4', '#7fd4f0', '#a8e063'];
  for (let i = 0; i < 11; i++) {
    const t = i / 10, x = 66 + t * 428;
    const y = 197 + Math.sin(t * Math.PI) * 26;
    line(c, x, y - 4, x, y + 3, '#6b4a2f', 2);
    circ(c, x, y + 9, 6, bulbCols[i % 4]);
  }

  // left window + cat (diff 3: cat leaves)
  rr(c, 76, 216, 118, 118, 8); c.fillStyle = '#6b4a2f'; c.fill();
  rr(c, 84, 224, 102, 102, 5); c.save(); c.clip();
  grad(c, 84, 224, 102, 102, [[0, '#ffe9c4'], [1, '#f7cf9a']]);
  rr(c, 96, 238, 34, 44, 3); c.fillStyle = '#b84a5e'; c.fill();
  circ(c, 160, 252, 13, '#f2c14e');
  if (!alt) cat(c, 138, 308, '#5b4a5e', '#3e3242');
  c.restore();
  line(c, 135, 224, 135, 326, '#6b4a2f', 6);
  rr(c, 70, 330, 130, 12, 4); c.fillStyle = '#8a5a30'; c.fill();
  flower(c, 92, 322, '#f28bb4', '#fff3b0', 0.8);
  flower(c, 176, 322, '#e4572e', '#fff3b0', 0.8);

  // door
  rr(c, 240, 216, 84, 206, 10); c.fillStyle = '#2e6d5e'; c.fill();
  rr(c, 254, 232, 56, 82, 8); c.fillStyle = '#aee2f5'; c.fill();
  line(c, 282, 232, 282, 314, '#2e6d5e', 5);
  circ(c, 310, 336, 6, '#f2c14e');
  rr(c, 254, 340, 56, 62, 6); c.strokeStyle = '#24564b'; c.lineWidth = 4; c.stroke();
  ell(c, 282, 430, 58, 10, '#b08968');

  // right window + menu board (diff 8: star becomes a heart)
  rr(c, 366, 216, 118, 118, 8); c.fillStyle = '#6b4a2f'; c.fill();
  rr(c, 374, 224, 102, 102, 5); c.save(); c.clip();
  grad(c, 374, 224, 102, 102, [[0, '#ffe9c4'], [1, '#f7cf9a']]);
  for (let i = 0; i < 3; i++) { circ(c, 402 + i * 26, 258, 12, '#f6c177'); ell(c, 402 + i * 26, 292, 15, 9, '#c97b4a'); }
  rr(c, 386, 306, 78, 10, 3); c.fillStyle = '#8a5a30'; c.fill();
  c.restore();
  line(c, 425, 224, 425, 326, '#6b4a2f', 6);
  poly(c, [[492, 268], [532, 268], [538, 348], [486, 348]], '#3b2a4a');
  poly(c, [[492, 268], [532, 268], [538, 348], [486, 348]], null);
  c.strokeStyle = '#8a5a30'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(492, 268); c.lineTo(532, 268); c.lineTo(538, 348); c.lineTo(486, 348); c.closePath(); c.stroke();
  if (!alt) star(c, 512, 292, 13, '#ffd94d');
  else {
    c.beginPath();
    c.moveTo(512, 306);
    c.bezierCurveTo(492, 288, 498, 272, 512, 284);
    c.bezierCurveTo(526, 272, 532, 288, 512, 306);
    c.fillStyle = '#f28bb4'; c.fill();
  }
  for (let i = 0; i < 3; i++) line(c, 498, 318 + i * 10, 526, 318 + i * 10, '#fdf6e3', 3);

  // pavement
  grad(c, 0, 420, PANEL_W, 40, [[0, '#cbb59a'], [1, '#a98f6f']]);
  for (let x = 0; x < PANEL_W; x += 70) line(c, x, 420, x - 12, 460, 'rgba(90,70,45,.4)', 3);

  // left table with cake (diff 4: cherry)
  ell(c, 128, 372, 52, 13, '#fdf6e3'); line(c, 128, 378, 128, 424, '#4a3548', 7);
  ell(c, 128, 428, 30, 7, '#4a3548');
  poly(c, [[104, 368], [152, 368], [146, 344], [110, 344]], '#f28bb4');
  rr(c, 108, 336, 40, 12, 5); c.fillStyle = '#fdf6e3'; c.fill();
  if (!alt) { circ(c, 128, 328, 9, '#d92038'); line(c, 128, 320, 136, 310, '#3e7d44', 3); }
  // chairs (diff 6: one chair colour)
  const chair = (x, col, flip) => {
    rr(c, x, 368, 12, 46, 5); c.fillStyle = col; c.fill();
    rr(c, x + (flip ? -34 : 12), 398, 36, 10, 4); c.fillStyle = col; c.fill();
    line(c, x + (flip ? -28 : 40), 408, x + (flip ? -28 : 40), 432, col, 6);
    line(c, x + 6, 414, x + 6, 432, col, 6);
  };
  chair(52, '#3a86c8', false);
  chair(206, alt ? '#e67e22' : '#3a86c8', true);

  // right table with cup (diff 5: cup colour) + planter (diff 7)
  ell(c, 430, 372, 52, 13, '#fdf6e3'); line(c, 430, 378, 430, 424, '#4a3548', 7);
  ell(c, 430, 428, 30, 7, '#4a3548');
  rr(c, 414, 340, 32, 26, 6); c.fillStyle = alt ? '#9b59d0' : '#e4572e'; c.fill();
  c.beginPath(); c.arc(450, 353, 9, -1.2, 1.2); c.strokeStyle = alt ? '#9b59d0' : '#e4572e'; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(426, 332); c.quadraticCurveTo(420, 320, 428, 312);
  c.strokeStyle = 'rgba(120,110,100,.7)'; c.lineWidth = 3; c.stroke();
  ell(c, 430, 370, 26, 6, '#e9dcbc');
  chair(354, '#27ae60', false);
  poly(c, [[486, 404], [538, 404], [530, 442], [494, 442]], '#c65b39');
  rr(c, 482, 394, 60, 14, 5); c.fillStyle = '#a84a2d'; c.fill();
  flower(c, 498, 378, alt ? '#7fd4f0' : '#f28bb4', '#fff3b0', 0.95);
  flower(c, 522, 370, alt ? '#7fd4f0' : '#e56aa0', '#fff3b0', 1.05);
  ell(c, 510, 392, 22, 10, '#4c9455');
}

export const LEVELS = [
  {
    id: 'room', name: 'The Cozy Room', sub: 'Lamplight, a sleeping cat, and seven quiet changes.',
    draw: drawRoom, time: 150, accent: '#f2a81d',
    diffs: [
      { x: 145, y: 84, r: 36, label: 'The moon became a star' },
      { x: 312, y: 88, r: 36, label: 'The painting lost its sun' },
      { x: 458, y: 96, r: 46, label: 'The clock tells a new time' },
      { x: 500, y: 220, r: 44, label: 'The lampshade changed colour' },
      { x: 338, y: 330, r: 46, label: 'The cat changed its coat' },
      { x: 290, y: 200, r: 34, label: 'A book spine changed colour' },
      { x: 76, y: 298, r: 42, label: 'The blossoms turned yellow' },
    ],
  },
  {
    id: 'garden', name: 'The Cottage Garden', sub: 'Apples, tulips and a bird with somewhere to be.',
    draw: drawGarden, time: 150, accent: '#55ab58',
    diffs: [
      { x: 470, y: 70, r: 46, label: 'A cloud slid over the sun' },
      { x: 128, y: 150, r: 62, label: 'The apples are not ripe yet' },
      { x: 332, y: 238, r: 38, label: 'The bird changed plumage' },
      { x: 422, y: 180, r: 36, label: 'The butterfly fluttered off' },
      { x: 490, y: 366, r: 44, label: 'The watering can changed colour' },
      { x: 76, y: 380, r: 40, label: 'The mushroom lost its spots' },
      { x: 166, y: 406, r: 52, label: 'The tulips changed colour' },
    ],
  },
  {
    id: 'harbor', name: 'Harbor at Dusk', sub: 'Sails, a lighthouse beam, and eight things adrift.',
    draw: drawHarbor, time: 165, accent: '#e56b6f',
    diffs: [
      { x: 250, y: 196, r: 58, label: 'The sail lost its stripes' },
      { x: 228, y: 104, r: 32, label: 'The flag changed colour' },
      { x: 478, y: 226, r: 56, label: 'The lighthouse stripes changed' },
      { x: 346, y: 104, r: 44, label: 'A seagull flew away' },
      { x: 92, y: 376, r: 42, label: 'The buoy changed colour' },
      { x: 404, y: 410, r: 52, label: 'The rowboat changed colour' },
      { x: 322, y: 352, r: 42, label: 'The fish stopped leaping' },
      { x: 96, y: 66, r: 48, label: 'The cloud shrank' },
    ],
  },
  {
    id: 'cafe', name: 'Café on the Corner', sub: 'Cake, coffee, string lights — the final sitting.',
    draw: drawCafe, time: 165, accent: '#c0392b',
    diffs: [
      { x: 212, y: 62, r: 36, label: 'The sign icon changed' },
      { x: 173, y: 150, r: 40, label: 'An awning stripe changed colour' },
      { x: 135, y: 300, r: 48, label: 'The window cat left' },
      { x: 128, y: 340, r: 38, label: 'The cherry is gone' },
      { x: 430, y: 352, r: 38, label: 'The cup changed colour' },
      { x: 196, y: 398, r: 42, label: 'A chair changed colour' },
      { x: 510, y: 382, r: 42, label: 'The planter flowers changed' },
      { x: 512, y: 292, r: 36, label: 'The menu board symbol changed' },
    ],
  },
];
