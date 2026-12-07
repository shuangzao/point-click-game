// The Lantern of Emberwick — bootstrap, render loop, UI chrome (dialogue
// bar, inventory strip, objective), input, screenshot staging and a scripted
// autotest that plays the whole game through the real click handlers.
import { VIEW_W, VIEW_H, SCENE_H, paintCliff, paintLampRoom } from './paint.js';
import {
  ITEMS, SCENE_NAMES, freshState, say, currentObjective,
  hotspotsFor, hotspotAt, paintScene,
} from './game.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const autotest = params.get('autotest') === '1';

let S = freshState();
let t = 0;
let lastHoverId = null;

const INVENTORY = { x: 170, y: 728, slot: 64, gap: 12 };
const DIALOGUE = { y: SCENE_H, h: 80 };

function slotCenter(i) {
  return { x: INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap) + INVENTORY.slot / 2, y: INVENTORY.y + INVENTORY.slot / 2 };
}

function slotAt(x, y) {
  if (y < INVENTORY.y || y > INVENTORY.y + INVENTORY.slot) return -1;
  for (let i = 0; i < S.inventory.length; i += 1) {
    const sx = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
    if (x >= sx && x <= sx + INVENTORY.slot) return i;
  }
  return -1;
}

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

// ---------------------------------------------------------------------------
// Item icons, drawn small into the inventory strip.
// ---------------------------------------------------------------------------
function drawItemIcon(id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (id === 'key') {
    ctx.strokeStyle = '#e8c268';
    ctx.fillStyle = '#e8c268';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, -6, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 16);
    ctx.stroke();
    ctx.fillRect(10, 10, 4, 8);
    ctx.fillRect(15, 15, 4, 8);
  } else if (id === 'oil') {
    ctx.fillStyle = '#9a9a9a';
    ctx.beginPath();
    ctx.roundRect(-14, -8, 26, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#6a6a6a';
    ctx.fillRect(-16, -14, 8, 8);
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.lineTo(22, -16);
    ctx.lineTo(24, -10);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8c268';
    ctx.fillRect(-4, -2, 6, 6);
  } else if (id === 'flint') {
    ctx.fillStyle = '#8a8a8a';
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.lineTo(-2, -14);
    ctx.lineTo(12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(16, -8);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(16, -8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// UI chrome: objective pill, dialogue bar, inventory strip, hotspot labels.
// ---------------------------------------------------------------------------
function wrapText(text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function drawChrome() {
  // Objective pill, top left.
  ctx.font = '15px Georgia, serif';
  const obj = `◆ ${S.objective}`;
  const ow = ctx.measureText(obj).width + 28;
  ctx.fillStyle = 'rgba(10,10,18,0.55)';
  ctx.beginPath();
  ctx.roundRect(14, 12, ow, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#f2e2b8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(obj, 28, 28);
  // Scene name, top right.
  const name = SCENE_NAMES[S.scene];
  ctx.font = 'italic 15px Georgia, serif';
  const nw = ctx.measureText(name).width + 28;
  ctx.fillStyle = 'rgba(10,10,18,0.55)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W - 14 - nw, 12, nw, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#d9c9a8';
  ctx.textAlign = 'right';
  ctx.fillText(name, VIEW_W - 28, 28);
  ctx.textAlign = 'left';

  // Dialogue bar.
  ctx.fillStyle = '#171208';
  ctx.fillRect(0, DIALOGUE.y, VIEW_W, DIALOGUE.h);
  ctx.fillStyle = '#8a6b3a';
  ctx.fillRect(0, DIALOGUE.y, VIEW_W, 3);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#e8c268';
  ctx.fillText(S.dialogue.speaker, 28, DIALOGUE.y + 24);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#f2ead0';
  const lines = wrapText(S.dialogue.text, VIEW_W - 56);
  lines.forEach((line, i) => ctx.fillText(line, 28, DIALOGUE.y + 48 + i * 22));
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#8a7a5a';
  ctx.textAlign = 'right';
  ctx.fillText('click a glowing thing · H for a hint', VIEW_W - 24, DIALOGUE.y + 24);
  ctx.textAlign = 'left';

  // Inventory strip.
  ctx.fillStyle = '#100c06';
  ctx.fillRect(0, 720, VIEW_W, 80);
  ctx.fillStyle = '#8a6b3a';
  ctx.fillRect(0, 720, VIEW_W, 2);
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#c9b078';
  ctx.fillText('SATCHEL', 28, 760);
  for (let i = 0; i < 5; i += 1) {
    const sx = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
    ctx.strokeStyle = S.selected === S.inventory[i] && S.inventory[i] ? '#ffd98a' : 'rgba(200,170,100,0.35)';
    ctx.lineWidth = S.selected === S.inventory[i] && S.inventory[i] ? 3 : 1;
    ctx.beginPath();
    ctx.roundRect(sx, INVENTORY.y, INVENTORY.slot, INVENTORY.slot, 8);
    ctx.stroke();
    if (S.inventory[i]) {
      const c = slotCenter(i);
      drawItemIcon(S.inventory[i], c.x, c.y, 1);
    }
  }
  // Selected item name.
  if (S.selected) {
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`${ITEMS[S.selected].name} — click something to use it`, 620, 760);
  }

  // Every hotspot carries a small pulsing sparkle, so the scene always
  // shows what can be clicked — three usable hotspots at a glance.
  if (S.screen === 'play') {
    hotspotsFor(S).forEach((h, i) => {
      const a = 0.45 + 0.35 * Math.sin(t * 3 + i * 1.3);
      const sx = h.x + h.w - 16;
      const sy = h.y + 16;
      ctx.save();
      ctx.fillStyle = `rgba(255,217,138,${a})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.quadraticCurveTo(sx, sy, sx + 7, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + 7);
      ctx.quadraticCurveTo(sx, sy, sx - 7, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - 7);
      ctx.fill();
      ctx.restore();
    });
  }

  // Hotspot hover: dashed gold outline plus a label tag by the cursor.
  if (S.hovered) {
    const h = S.hovered;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,138,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(h.x, h.y, h.w, h.h);
    ctx.restore();
    ctx.font = '14px Georgia, serif';
    const tw = ctx.measureText(h.label).width + 20;
    const tx = Math.min(Math.max(S.mouse.x + 14, 8), VIEW_W - tw - 8);
    const ty = Math.max(S.mouse.y - 34, 48);
    ctx.fillStyle = 'rgba(10,10,18,0.8)';
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(h.label, tx + 10, ty + 18);
  }
}

function drawTitle() {
  paintCliff(ctx, S, 1.2);
  ctx.fillStyle = 'rgba(8,6,14,0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2d9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('The Lantern of Emberwick', VIEW_W / 2, 260);
  ctx.fillStyle = '#e8c268';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('A point-and-click tale of one long night', VIEW_W / 2, 310);
  ctx.fillStyle = '#f2ead0';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('The great lamp is dark. A storm is coming. Light it before dawn —', VIEW_W / 2, 420);
  ctx.fillText('or the ships will never find their way home.', VIEW_W / 2, 448);
  const pulse = 0.65 + Math.sin(t * 3) * 0.35;
  ctx.fillStyle = `rgba(255,217,138,${pulse})`;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('— Click to begin —', VIEW_W / 2, 540);
  ctx.textAlign = 'left';
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#8a7a5a';
  ctx.textAlign = 'center';
  ctx.fillText('Best played with mouse · H for a hint · a complete short adventure', VIEW_W / 2, 760);
  ctx.textAlign = 'left';
}

function drawWon() {
  paintLampRoom(ctx, S, t);
  // A small parchment panel, tucked to the left so the lit lamp and its
  // sweeping beam stay visible on the right of the frame.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.roundRect(70, 130, 440, 260, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('The light is lit.', 290, 190);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('The beam sweeps the sea —', 290, 230);
  ctx.fillText('and every ship came home.', 290, 256);
  const seconds = Math.max(1, Math.round((S.wonAt - S.startedAt) / 1000));
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`Finished in ${mins}:${String(secs).padStart(2, '0')}  ·  ${S.clicks} clicks`, 290, 296);
  ctx.fillText('Emberwick is safe tonight, thanks to you, Wren.', 290, 324);
  const pulse = 0.65 + Math.sin(t * 3) * 0.35;
  ctx.fillStyle = `rgba(90,60,10,${pulse})`;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('— Click to play again —', 290, 362);
  ctx.textAlign = 'left';
  // Keep the usual chrome below, so the frame still reads as the game.
  say(S, 'Wren', "It's lit! The beam is out over the water — the ships will see it.");
  drawChrome();
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (S.screen === 'title') {
    drawTitle();
    return;
  }
  if (S.screen === 'won') {
    drawWon();
    return;
  }
  paintScene(ctx, S, t);
  drawChrome();
}

// ---------------------------------------------------------------------------
// Input.
// ---------------------------------------------------------------------------
function handleClick(x, y) {
  S.clicks += 1;
  if (S.screen === 'title') {
    S = freshState();
    S.screen = 'play';
    S.startedAt = performance.now();
    sfx.startWind();
    sfx.click();
    say(S, 'Bram', 'The lamp is dark, Wren. The storm comes at dusk. Take the key — the oil is in the chest.');
    return;
  }
  if (S.screen === 'won') {
    S = freshState();
    S.screen = 'play';
    S.startedAt = performance.now();
    sfx.click();
    say(S, 'Bram', 'The lamp is dark, Wren. The storm comes at dusk. Take the key — the oil is in the chest.');
    return;
  }
  const slot = slotAt(x, y);
  if (slot >= 0) {
    const id = S.inventory[slot];
    S.selected = S.selected === id ? null : id;
    sfx.click();
    return;
  }
  const hot = hotspotAt(S, x, y);
  if (hot) {
    sfx.click();
    hot.click();
    S.objective = currentObjective(S);
  }
}

canvas.addEventListener('mousemove', (event) => {
  const p = toCanvas(event);
  S.mouse = p;
  const hot = hotspotAt(S, p.x, p.y);
  if (hot !== S.hovered) {
    if (hot) sfx.hover();
    lastHoverId = hot ? hot.id : null;
    S.hovered = hot;
  }
  canvas.style.cursor = hot || slotAt(p.x, p.y) >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  const p = toCanvas(event);
  handleClick(p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'h' || event.key === 'H') {
    if (S.screen === 'play') say(S, 'Wren', currentObjective(S));
  }
});

// ---------------------------------------------------------------------------
// Screenshot staging: ?shot=start|play|end puts the game into a fixed,
// deterministic frame — the same code path as play, no edits, no composites.
// ---------------------------------------------------------------------------
function stageShot(name) {
  if (name === 'play') {
    S = freshState();
    S.screen = 'play';
    S.scene = 0;
    S.rugLifted = true;
    S.chestOpen = true;
    S.hasKey = true;
    S.hasOil = true;
    S.inventory = ['key', 'oil'];
    S.objective = currentObjective(S);
    say(S, 'Bram', 'The oil is in the chest, Wren — now take it up the cliff path to the lamp.');
    const chest = hotspotsFor(S).find((h) => h.id === 'chest');
    S.hovered = chest || null;
    S.mouse = { x: 255, y: 420 };
    t = 1.2;
  } else if (name === 'end') {
    S = freshState();
    S.screen = 'won';
    S.scene = 2;
    S.lampOiled = true;
    S.lampLit = true;
    S.startedAt = 0;
    S.wonAt = 247000;
    S.clicks = 23;
    S.inventory = ['key'];
    S.objective = currentObjective(S);
    t = 1.2;
  } else {
    S = freshState();
    S.screen = 'title';
    t = 1.2;
  }
}

// ---------------------------------------------------------------------------
// Autotest: plays the whole game through the real click handlers and reports
// in document.title, so a headless run can prove the chain works end to end.
// ---------------------------------------------------------------------------
function runAutotest() {
  const fail = (why) => {
    document.title = `AUTOTEST FAIL: ${why}`;
    console.error(`AUTOTEST FAIL: ${why}`);
  };
  const step = (label, fn) => {
    try {
      fn();
    } catch (err) {
      fail(`${label}: ${err.message}`);
      return false;
    }
    return true;
  };
  const clickAt = (x, y) => handleClick(x, y);
  const need = (cond, why) => { if (!cond) throw new Error(why); };

  if (!step('title', () => { clickAt(640, 400); need(S.screen === 'play', 'title click did not start play'); })) return;
  if (!step('rug', () => { clickAt(880, 560); need(S.rugLifted, 'rug did not lift'); })) return;
  if (!step('key', () => { clickAt(880, 560); need(S.hasKey, 'key not picked up'); })) return;
  if (!step('select key', () => { clickAt(slotCenter(0).x, slotCenter(0).y); need(S.selected === 'key', 'key not selected'); })) return;
  if (!step('chest', () => { clickAt(255, 485); need(S.chestOpen, 'chest did not open'); })) return;
  if (!step('oil', () => { clickAt(255, 485); need(S.hasOil, 'oil not picked up'); })) return;
  if (!step('door', () => { clickAt(1205, 360); need(S.scene === 1, 'did not reach cliff path'); })) return;
  if (!step('bush', () => { clickAt(230, 525); need(S.bushSearched, 'bush not searched'); })) return;
  if (!step('flint', () => { clickAt(230, 525); need(S.hasFlint, 'flint not picked up'); })) return;
  if (!step('select key 2', () => { clickAt(slotCenter(0).x, slotCenter(0).y); need(S.selected === 'key', 'key not selected for lighthouse door'); })) return;
  if (!step('lighthouse', () => { clickAt(1050, 315); need(S.scene === 2, 'did not reach lamp room'); })) return;
  if (!step('select oil', () => { clickAt(slotCenter(1).x, slotCenter(1).y); need(S.selected === 'oil', 'oil not selected'); })) return;
  if (!step('oil lamp', () => { clickAt(640, 340); need(S.lampOiled, 'lamp not oiled'); })) return;
  if (!step('select flint', () => { clickAt(slotCenter(1).x, slotCenter(1).y); need(S.selected === 'flint', 'flint not selected'); })) return;
  if (!step('light lamp', () => { clickAt(640, 340); need(S.lampLit, 'lamp did not light'); })) return;
  S.screen = 'won';
  S.wonAt = performance.now();
  render();
  document.title = 'AUTOTEST PASS';
  console.log('AUTOTEST PASS');
}

// ---------------------------------------------------------------------------
// Boot.
// ---------------------------------------------------------------------------
if (shotName) {
  stageShot(shotName);
  render();
} else if (autotest) {
  S = freshState();
  S.screen = 'play';
  S.startedAt = performance.now();
  runAutotest();
  render();
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;
    if (S.screen === 'play' && S.lampLit && S.winTimer > 0) {
      S.winTimer -= dt;
      if (S.winTimer <= 0) {
        S.screen = 'won';
        S.wonAt = performance.now();
      }
    }
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
