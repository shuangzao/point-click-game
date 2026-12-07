// Painterly canvas art for The Lantern of Emberwick. Every scene is drawn
// from code — layered gradients, soft shapes, deterministic speckle grain —
// so the game ships no image files and every frame is a real render of its
// own code. All randomness comes from a seeded generator, so a scene with
// the same seed always paints the same picture.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SCENE_H = 640;

/** Small deterministic generator (mulberry32) so renders never wobble. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function softGlow(ctx, x, y, r, color, alpha = 0.55) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Deterministic speckle grain over a rectangle: the "painted" texture. */
function grain(ctx, seed, x, y, w, h, count, dark = true) {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const px = x + r() * w;
    const py = y + r() * h;
    const a = 0.03 + r() * 0.05;
    ctx.fillStyle = dark ? `rgba(20,12,8,${a})` : `rgba(255,240,210,${a})`;
    ctx.fillRect(px, py, 1 + r() * 2, 1 + r() * 2);
  }
  ctx.restore();
}

function vignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(8,6,10,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** A soft cloud: overlapping pale ellipses, low alpha. */
function cloud(ctx, x, y, s, color, alpha = 0.5) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (const [dx, dy, rx, ry] of [[0, 0, 70, 20], [-55, 8, 45, 15], [55, 8, 48, 15], [-25, -12, 40, 14], [28, -10, 42, 14]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function stars(ctx, seed, count, yMax) {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const x = r() * VIEW_W;
    const y = r() * yMax;
    const a = 0.25 + r() * 0.6;
    const s = r() < 0.12 ? 2.4 : 1.4;
    ctx.fillStyle = `rgba(255,248,225,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Wren, the keeper's apprentice: teal hooded cloak, face in shadow, a
 *  small lantern glowing in one hand. Drawn at floor position (x, y). */
export function drawWren(ctx, x, y, s = 1, flip = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  // Cloak: a bell of deep teal with a darker hem and a rope belt.
  ctx.fillStyle = '#1f6f6b';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-40, -78, -16, -96);
  ctx.quadraticCurveTo(0, -104, 16, -96);
  ctx.quadraticCurveTo(40, -78, 34, 0);
  ctx.quadraticCurveTo(0, 8, -34, 0);
  ctx.fill();
  ctx.fillStyle = '#175550';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(0, 8, 34, 0);
  ctx.lineTo(30, -14);
  ctx.quadraticCurveTo(0, -7, -30, -14);
  ctx.closePath();
  ctx.fill();
  // Hood and shadowed face.
  ctx.fillStyle = '#1f6f6b';
  ctx.beginPath();
  ctx.arc(0, -108, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12262b';
  ctx.beginPath();
  ctx.ellipse(0, -106, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Two small eyes catching the light.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(-5, -108, 1.8, 0, Math.PI * 2);
  ctx.arc(5, -108, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Belt and clasp.
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, -42);
  ctx.quadraticCurveTo(0, -34, 26, -42);
  ctx.stroke();
  ctx.fillStyle = '#e8c268';
  ctx.beginPath();
  ctx.arc(0, -38, 4, 0, Math.PI * 2);
  ctx.fill();
  // Lantern arm: a little brass lantern swinging at her side.
  ctx.strokeStyle = '#1f6f6b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(18, -72);
  ctx.quadraticCurveTo(38, -58, 40, -38);
  ctx.stroke();
  ctx.fillStyle = '#3a2c14';
  ctx.fillRect(33, -40, 14, 20);
  ctx.fillStyle = '#ffca6a';
  ctx.fillRect(36, -37, 8, 14);
  softGlow(ctx, 40, -28, 34, '#ffbf5e', 0.5);
  ctx.restore();
}

/** Bram, the old keeper, sitting by the fire in a brown robe. */
export function drawBram(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Seated robe.
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.quadraticCurveTo(-42, -52, -18, -64);
  ctx.lineTo(18, -64);
  ctx.quadraticCurveTo(42, -52, 36, 0);
  ctx.quadraticCurveTo(0, 8, -36, 0);
  ctx.fill();
  // Head, white beard and cap.
  ctx.fillStyle = '#d9a986';
  ctx.beginPath();
  ctx.arc(0, -78, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.moveTo(-16, -72);
  ctx.quadraticCurveTo(-14, -44, 0, -40);
  ctx.quadraticCurveTo(14, -44, 16, -72);
  ctx.quadraticCurveTo(0, -62, -16, -72);
  ctx.fill();
  ctx.fillStyle = '#4a3a28';
  ctx.beginPath();
  ctx.arc(0, -90, 20, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-20, -92, 40, 6);
  ctx.restore();
}

/** A gull gliding past, wings mid-flap. */
export function drawGull(ctx, x, y, s, flap) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#f2ede2';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const lift = Math.sin(flap) * 8;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-6, -8 - lift, 0, 0);
  ctx.quadraticCurveTo(6, -8 - lift, 16, 0);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Scene 1 — the keeper's cottage, warm firelight against a stormy dusk.
// ---------------------------------------------------------------------------
export function paintCottage(ctx, S, t) {
  // Plank walls in warm brown.
  ctx.fillStyle = gradient(ctx, 0, 0, 0, SCENE_H, [[0, '#7a5233'], [1, '#54371f']]);
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  ctx.strokeStyle = 'rgba(30,18,8,0.35)';
  ctx.lineWidth = 2;
  for (let y = 64; y < SCENE_H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  for (let x = 120; x < VIEW_W; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SCENE_H);
    ctx.stroke();
  }
  // Wooden floor.
  ctx.fillStyle = gradient(ctx, 0, 520, 0, SCENE_H, [[0, '#8a5f36'], [1, '#5e3d1e']]);
  ctx.fillRect(0, 520, VIEW_W, SCENE_H - 520);
  ctx.strokeStyle = 'rgba(30,18,8,0.3)';
  for (let y = 556; y < SCENE_H; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Window: stormy dusk outside, rain streaks.
  ctx.save();
  ctx.fillStyle = '#2c3550';
  ctx.fillRect(880, 96, 260, 220);
  const wg = gradient(ctx, 880, 96, 880, 316, [[0, '#3d4a6e'], [0.6, '#8a6a72'], [1, '#c98a5e']]);
  ctx.fillStyle = wg;
  ctx.fillRect(892, 108, 236, 196);
  ctx.fillStyle = '#e8d9a8';
  ctx.beginPath();
  ctx.arc(1050, 150, 22, 0, Math.PI * 2);
  ctx.fill();
  softGlow(ctx, 1050, 150, 60, '#e8c268', 0.35);
  ctx.strokeStyle = 'rgba(200,215,240,0.5)';
  ctx.lineWidth = 2;
  const rain = rng(7);
  for (let i = 0; i < 26; i += 1) {
    const rx = 892 + rain() * 236;
    const ry = 108 + rain() * 196;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 14);
    ctx.stroke();
  }
  ctx.strokeStyle = '#3a2812';
  ctx.lineWidth = 12;
  ctx.strokeRect(880, 96, 260, 220);
  ctx.beginPath();
  ctx.moveTo(1010, 96);
  ctx.lineTo(1010, 316);
  ctx.moveTo(880, 206);
  ctx.lineTo(1140, 206);
  ctx.stroke();
  ctx.restore();
  // Bookshelf with crooked books.
  ctx.fillStyle = '#4a2f18';
  ctx.fillRect(140, 120, 190, 300);
  const br = rng(11);
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const y = 150 + shelf * 92;
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(150, y + 58, 170, 8);
    for (let b = 0; b < 8; b += 1) {
      const bw = 12 + br() * 10;
      const bh = 40 + br() * 16;
      const hue = ['#a33f2e', '#2e6b4f', '#b98a2e', '#4a5a8a', '#7a4a6b'][Math.floor(br() * 5)];
      ctx.fillStyle = hue;
      ctx.fillRect(156 + b * 20, y + 58 - bh, bw, bh);
    }
  }
  // Fireplace with a living fire.
  ctx.fillStyle = '#5e5348';
  ctx.fillRect(470, 300, 220, 220);
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(580, 470, 62, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(518, 470, 124, 50);
  const flick = Math.sin(t * 7) * 6 + Math.sin(t * 13) * 3;
  const flame = gradient(ctx, 580, 400, 580, 480, [[0, '#ffe9a8'], [0.5, '#ff9a3c'], [1, '#c33d12']]);
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(548, 478);
  ctx.quadraticCurveTo(540, 430, 566, 408 + flick);
  ctx.quadraticCurveTo(580, 392 + flick, 594, 408 + flick);
  ctx.quadraticCurveTo(620, 430, 612, 478);
  ctx.closePath();
  ctx.fill();
  softGlow(ctx, 580, 440, 150, '#ff9a3c', 0.4);
  // Logs.
  ctx.fillStyle = '#4a2c14';
  ctx.fillRect(540, 470, 80, 12);
  ctx.fillRect(548, 482, 64, 10);
  // Woven rug (hides the brass key until lifted).
  ctx.fillStyle = '#8a2f2a';
  ctx.beginPath();
  ctx.ellipse(880, 560, 190, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a648';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(880, 560, 150, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(880, 560, 100, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (S.rugLifted) {
    // Rug pulled aside, key glinting on the floorboards.
    ctx.fillStyle = '#8a2f2a';
    ctx.beginPath();
    ctx.ellipse(1010, 540, 120, 30, -0.25, 0, Math.PI * 2);
    ctx.fill();
    if (!S.hasKey) {
      ctx.fillStyle = '#e8c268';
      ctx.beginPath();
      ctx.arc(830, 556, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(830, 550, 16, 5);
      softGlow(ctx, 838, 556, 26, '#e8c268', 0.6);
    }
  }
  // Old chest (locked until opened with the key).
  ctx.fillStyle = '#4a2f14';
  ctx.fillRect(180, 460, 150, 80);
  ctx.fillStyle = '#5e3d1e';
  ctx.beginPath();
  ctx.moveTo(180, 460);
  ctx.quadraticCurveTo(255, 420, 330, 460);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2e1c0a';
  ctx.lineWidth = 4;
  ctx.strokeRect(180, 460, 150, 80);
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(243, 452, 24, 26);
  if (S.chestOpen) {
    ctx.fillStyle = '#3a2412';
    ctx.fillRect(196, 430, 118, 34);
    if (!S.hasOil) {
      ctx.fillStyle = '#7a7a7a';
      ctx.fillRect(230, 428, 26, 34);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(242, 414, 6, 16);
      softGlow(ctx, 243, 432, 22, '#c9c9c9', 0.4);
    }
  }
  // Door to the cliff path.
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(1150, 200, 110, 320);
  ctx.fillStyle = '#5e3d1e';
  ctx.fillRect(1162, 212, 86, 296);
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.arc(1232, 370, 6, 0, Math.PI * 2);
  ctx.fill();
  // Bram by the fire, Wren near the chest.
  drawBram(ctx, 700, 540, 1.05);
  drawWren(ctx, 420, 540, 1);
  grain(ctx, 21, 0, 0, VIEW_W, SCENE_H, 900);
  vignette(ctx, VIEW_W, SCENE_H);
}

// ---------------------------------------------------------------------------
// Scene 2 — the cliff path at dusk: sea, gulls, the dark lighthouse ahead.
// ---------------------------------------------------------------------------
export function paintCliff(ctx, S, t) {
  // Dusk sky.
  ctx.fillStyle = gradient(ctx, 0, 0, 0, 420, [[0, '#2c2a55'], [0.45, '#7a4a72'], [0.8, '#d98a5e'], [1, '#e8b478']]);
  ctx.fillRect(0, 0, VIEW_W, 420);
  stars(ctx, 31, 70, 180);
  ctx.fillStyle = '#f2d9a8';
  ctx.beginPath();
  ctx.arc(980, 130, 30, 0, Math.PI * 2);
  ctx.fill();
  softGlow(ctx, 980, 130, 110, '#f2d9a8', 0.4);
  cloud(ctx, 260, 110, 1.1, '#e8c9d9', 0.4);
  cloud(ctx, 700, 70, 0.8, '#d9b9c9', 0.35);
  cloud(ctx, 1120, 190, 1.3, '#e8b478', 0.35);
  // Sea with a moon path and rolling waves.
  ctx.fillStyle = gradient(ctx, 0, 330, 0, 470, [[0, '#4a5a7a'], [1, '#232c4a']]);
  ctx.fillRect(0, 330, VIEW_W, 140);
  ctx.fillStyle = 'rgba(242,217,168,0.35)';
  for (let i = 0; i < 6; i += 1) {
    const w = 90 - i * 10;
    ctx.fillRect(980 - w / 2 + Math.sin(t * 0.8 + i) * 6, 340 + i * 20, w, 5);
  }
  ctx.strokeStyle = 'rgba(220,230,250,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = 350 + i * 24;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * 1.4 + i * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Rocky shore and the lighthouse silhouette.
  ctx.fillStyle = '#2c2a35';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(240, 440);
  ctx.lineTo(420, 470);
  ctx.lineTo(640, 452);
  ctx.lineTo(900, 470);
  ctx.lineTo(VIEW_W, 448);
  ctx.lineTo(VIEW_W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
  // The lighthouse, tall and dark, its lamp unlit.
  ctx.fillStyle = '#1c1a26';
  ctx.beginPath();
  ctx.moveTo(1010, 470);
  ctx.lineTo(1030, 210);
  ctx.lineTo(1070, 210);
  ctx.lineTo(1090, 470);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c1a26';
  ctx.fillRect(1022, 176, 56, 36);
  ctx.fillStyle = S.lampLit ? '#ffd98a' : '#3a3648';
  ctx.fillRect(1030, 184, 40, 22);
  if (S.lampLit) softGlow(ctx, 1050, 195, 70, '#ffd98a', 0.7);
  ctx.fillStyle = '#1c1a26';
  ctx.beginPath();
  ctx.moveTo(1016, 176);
  ctx.lineTo(1050, 150);
  ctx.lineTo(1084, 176);
  ctx.closePath();
  ctx.fill();
  // Cliff grass in the foreground.
  ctx.fillStyle = gradient(ctx, 0, 470, 0, SCENE_H, [[0, '#3d5230'], [1, '#232f1c']]);
  ctx.fillRect(0, 470, VIEW_W, SCENE_H - 470);
  const gr = rng(41);
  ctx.strokeStyle = '#5a7a42';
  ctx.lineWidth = 2;
  for (let i = 0; i < 90; i += 1) {
    const x = gr() * VIEW_W;
    const y = 480 + gr() * 150;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (gr() - 0.5) * 8, y - 8 - gr() * 10);
    ctx.stroke();
  }
  // Stone path.
  ctx.fillStyle = '#8a8072';
  ctx.beginPath();
  ctx.moveTo(520, SCENE_H);
  ctx.lineTo(600, 470);
  ctx.lineTo(760, 470);
  ctx.lineTo(880, SCENE_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,32,24,0.4)';
  for (let i = 0; i < 5; i += 1) {
    const y = 500 + i * 26;
    ctx.beginPath();
    ctx.moveTo(560 + i * 6, y);
    ctx.lineTo(820 - i * 6, y);
    ctx.stroke();
  }
  // Lantern post (unlit) beside the path.
  ctx.fillStyle = '#2e2014';
  ctx.fillRect(470, 380, 10, 110);
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(458, 356, 34, 28);
  ctx.fillStyle = S.lampLit ? '#ffd98a' : '#4a4038';
  ctx.fillRect(463, 361, 24, 18);
  if (S.lampLit) softGlow(ctx, 475, 370, 40, '#ffd98a', 0.5);
  // Bramble bush (hides the flint).
  ctx.fillStyle = '#2c4426';
  for (const [bx, by, br] of [[180, 520, 46], [220, 505, 52], [260, 522, 44], [205, 545, 50]]) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1c2f18';
  ctx.lineWidth = 2;
  const br2 = rng(51);
  for (let i = 0; i < 24; i += 1) {
    const x = 150 + br2() * 140;
    const y = 490 + br2() * 70;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8, y - 8);
    ctx.stroke();
  }
  if (S.bushSearched && !S.hasFlint) {
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.moveTo(210, 528);
    ctx.lineTo(222, 516);
    ctx.lineTo(232, 528);
    ctx.closePath();
    ctx.fill();
    softGlow(ctx, 221, 522, 24, '#d9d9d9', 0.5);
  }
  // Wooden sign.
  ctx.fillStyle = '#5e4020';
  ctx.fillRect(828, 420, 10, 90);
  ctx.fillStyle = '#7a5a30';
  ctx.fillRect(790, 386, 88, 44);
  ctx.strokeStyle = '#3a2812';
  ctx.lineWidth = 3;
  ctx.strokeRect(790, 386, 88, 44);
  ctx.fillStyle = '#2e2014';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERWICK', 834, 404);
  ctx.font = '12px Georgia, serif';
  ctx.fillText('LIGHT  ·  1/2 mi', 834, 422);
  // Gulls.
  drawGull(ctx, 340 + Math.sin(t * 0.5) * 40, 150, 1, t * 3);
  drawGull(ctx, 620 + Math.cos(t * 0.4) * 50, 110, 0.8, t * 3 + 2);
  // Wren on the path.
  drawWren(ctx, 660, 600, 1.05);
  grain(ctx, 61, 0, 0, VIEW_W, SCENE_H, 800);
  vignette(ctx, VIEW_W, SCENE_H);
}

// ---------------------------------------------------------------------------
// Scene 3 — the lamp room at the top of the lighthouse, night all around.
// ---------------------------------------------------------------------------
export function paintLampRoom(ctx, S, t) {
  // Night sky through the great windows.
  ctx.fillStyle = gradient(ctx, 0, 0, 0, SCENE_H, [[0, '#0e1030'], [0.6, '#1e2a55'], [1, '#3d4a72']]);
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  stars(ctx, 71, 130, 420);
  ctx.fillStyle = '#f2ead0';
  ctx.beginPath();
  ctx.arc(1050, 110, 26, 0, Math.PI * 2);
  ctx.fill();
  softGlow(ctx, 1050, 110, 90, '#f2ead0', 0.35);
  // Sea far below.
  ctx.fillStyle = '#16203c';
  ctx.fillRect(0, 470, VIEW_W, 170);
  ctx.fillStyle = 'rgba(242,234,208,0.25)';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(1010 + Math.sin(t * 0.7 + i) * 8 - (60 - i * 8) / 2, 480 + i * 26, 60 - i * 8, 4);
  }
  // Round stone floor and brass-railed walls.
  ctx.fillStyle = gradient(ctx, 0, 470, 0, SCENE_H, [[0, '#6b5a44'], [1, '#3d3222']]);
  ctx.fillRect(0, 470, VIEW_W, SCENE_H - 470);
  ctx.strokeStyle = 'rgba(20,14,8,0.4)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW_W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x - 30, SCENE_H);
    ctx.stroke();
  }
  // Window frames: tall arches around the room.
  ctx.fillStyle = '#2c2418';
  for (const x of [60, 330, 890, 1160]) {
    ctx.fillRect(x, 60, 60, 410);
  }
  // The great Fresnel lamp on its brass pedestal.
  ctx.fillStyle = '#4a3a20';
  ctx.fillRect(590, 470, 100, 70);
  ctx.fillStyle = '#6b5426';
  ctx.fillRect(575, 440, 130, 34);
  ctx.fillStyle = '#2e2410';
  ctx.fillRect(600, 240, 80, 200);
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 3;
  for (let y = 260; y < 430; y += 28) {
    ctx.beginPath();
    ctx.moveTo(600, y);
    ctx.lineTo(680, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a743a';
  ctx.lineWidth = 6;
  ctx.strokeRect(600, 240, 80, 200);
  ctx.beginPath();
  ctx.moveTo(600, 240);
  ctx.lineTo(640, 210);
  ctx.lineTo(680, 240);
  ctx.closePath();
  ctx.fillStyle = '#6b5426';
  ctx.fill();
  const lit = S.lampLit;
  const glowColor = lit ? '#ffe9a8' : S.lampOiled ? '#8a7a5a' : '#3a3644';
  ctx.fillStyle = glowColor;
  ctx.fillRect(612, 252, 56, 176);
  if (lit) {
    softGlow(ctx, 640, 340, 190, '#ffd98a', 0.75);
    // The sweeping beam: a rotating wedge of gold across the night.
    const ang = t * 0.5;
    ctx.save();
    ctx.translate(640, 340);
    ctx.rotate(Math.sin(ang) * 0.5 - 0.4);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,220,140,0.5)');
    beam.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(560, -90);
    ctx.lineTo(560, 90);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (S.lampOiled) {
    softGlow(ctx, 640, 340, 70, '#c9b078', 0.3);
  }
  // Keeper's logbook on its stand.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(180, 470, 14, 70);
  ctx.fillRect(150, 452, 74, 18);
  ctx.fillStyle = '#d9c9a8';
  ctx.beginPath();
  ctx.moveTo(150, 452);
  ctx.lineTo(187, 436);
  ctx.lineTo(224, 452);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(162, 442 + i * 4);
    ctx.lineTo(212, 442 + i * 4);
    ctx.stroke();
  }
  // Stairs down, a dark arch.
  ctx.fillStyle = '#171008';
  ctx.beginPath();
  ctx.moveTo(1150, 540);
  ctx.lineTo(1150, 440);
  ctx.quadraticCurveTo(1210, 400, 1270, 440);
  ctx.lineTo(1270, 540);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3a22';
  ctx.lineWidth = 5;
  ctx.stroke();
  // Wren at the lamp.
  drawWren(ctx, 460, 600, 1.05);
  grain(ctx, 81, 0, 0, VIEW_W, SCENE_H, 700);
  vignette(ctx, VIEW_W, SCENE_H);
}
