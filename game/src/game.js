// The Lantern of Emberwick — game logic: scenes, hotspots, inventory,
// dialogue and the puzzle chain. The art lives in paint.js; this file
// decides what happens when the player clicks something.
import { SCENE_H, VIEW_W, paintCottage, paintCliff, paintLampRoom } from './paint.js';
import { sfx } from './audio.js';

export const SCENE_NAMES = ["The Keeper's Cottage", 'The Cliff Path', 'The Lamp Room'];

// The three things Wren can carry. Icons are drawn by main.js.
export const ITEMS = {
  key: { name: 'Brass Key' },
  oil: { name: 'Oil Can' },
  flint: { name: 'Flint & Steel' },
};

export function freshState() {
  return {
    screen: 'title', // title | play | won
    scene: 0,
    rugLifted: false,
    hasKey: false,
    chestOpen: false,
    hasOil: false,
    bushSearched: false,
    hasFlint: false,
    doorOpen: false,
    lampOiled: false,
    lampLit: false,
    inventory: [],
    selected: null, // id of the selected inventory item, or null
    dialogue: { speaker: 'Wren', text: 'Click to begin the night.' },
    objective: 'Light the great lamp before the storm hits.',
    clicks: 0,
    startedAt: 0,
    wonAt: 0,
    hovered: null,
    mouse: { x: -1, y: -1 },
    winTimer: 0,
  };
}

export function say(S, speaker, text) {
  S.dialogue = { speaker, text };
}

/** The current goal, derived from how far the lamp-lighting chain has got. */
export function currentObjective(S) {
  if (S.lampLit) return 'The light is lit — Emberwick is safe.';
  if (S.lampOiled) return 'The lamp is oiled. Strike the flint on it.';
  if (S.hasFlint) return 'Light the great lamp in the lamp room.';
  if (S.hasOil) return 'Carry the oil up the cliff path to the lighthouse.';
  if (S.hasKey) return 'The chest is locked — the key should open it.';
  return 'Find a way to open the old chest. Something glints under the rug.';
}

function give(S, id) {
  if (!S.inventory.includes(id)) S.inventory.push(id);
  S[`has${id[0].toUpperCase()}${id.slice(1)}`] = true;
  S.objective = currentObjective(S);
}

function useSelected(S, hotspot) {
  const want = hotspot.needs;
  if (!want) return false;
  if (S.selected === want) {
    S.selected = null;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Hotspots. Each scene lists its clickable regions with a label and what a
// click does. `needs` names the inventory item a use requires.
// ---------------------------------------------------------------------------
export function hotspotsFor(S) {
  if (S.screen !== 'play') return [];
  if (S.scene === 0) {
    return [
      {
        id: 'rug', x: 700, y: 520, w: 360, h: 80, label: 'Woven rug',
        click() {
          if (!S.rugLifted) {
            S.rugLifted = true;
            sfx.click();
            say(S, 'Wren', 'The rug is pulled aside — something brass glints on the floorboards.');
          } else if (!S.hasKey) {
            give(S, 'key');
            sfx.pickup();
            say(S, 'Wren', 'A brass key! Old Bram must have hidden it here years ago.');
          } else {
            say(S, 'Wren', 'Just a rug. The key is already in my satchel.');
          }
        },
      },
      {
        id: 'chest', x: 170, y: 420, w: 170, h: 130, label: 'Old chest', needs: 'key',
        click() {
          if (S.chestOpen) {
            if (!S.hasOil) {
              give(S, 'oil');
              sfx.pickup();
              say(S, 'Wren', 'The oil can — still half full. This will fill the great lamp.');
            } else {
              say(S, 'Wren', 'Empty now, apart from dust and a very old mouse nest.');
            }
            return;
          }
          if (!S.hasKey) {
            sfx.wrong();
            say(S, 'Wren', "Locked tight. The key must be somewhere in this room.");
            return;
          }
          if (useSelected(S, this)) {
            S.chestOpen = true;
            sfx.unlock();
            say(S, 'Wren', 'The key turns with a rusty click. Inside: an oil can!');
          } else {
            say(S, 'Wren', 'Locked. I should use the brass key on it — select it in my satchel first.');
          }
        },
      },
      {
        id: 'window', x: 880, y: 96, w: 260, h: 220, label: 'Storm window',
        click() {
          sfx.click();
          say(S, 'Bram', 'See how the sea heaves? The storm will be on us by dusk. The lamp must burn tonight.');
        },
      },
      {
        id: 'bookshelf', x: 140, y: 120, w: 190, h: 300, label: 'Bookshelf',
        click() {
          sfx.click();
          say(S, 'Wren', 'Logbooks of every ship the lamp has saved. One day my name will be in one.');
        },
      },
      {
        id: 'bram', x: 664, y: 420, w: 80, h: 130, label: 'Old Bram',
        click() {
          sfx.click();
          say(S, 'Bram', 'The lamp is dark, Wren. The storm comes at dusk. Take the key — the oil is in the chest.');
        },
      },
      {
        id: 'door', x: 1150, y: 200, w: 110, h: 320, label: 'Door to the cliff path',
        click() {
          sfx.click();
          goScene(S, 1);
          say(S, 'Wren', 'The wind off the sea smells of rain. The lighthouse stands at the end of the path.');
        },
      },
      {
        id: 'wren', x: 386, y: 420, w: 70, h: 130, label: 'Wren',
        click() {
          sfx.click();
          say(S, 'Wren', currentObjective(S));
        },
      },
    ];
  }
  if (S.scene === 1) {
    return [
      {
        id: 'bush', x: 140, y: 470, w: 180, h: 110, label: 'Bramble bush',
        click() {
          if (!S.bushSearched) {
            S.bushSearched = true;
            sfx.click();
            say(S, 'Wren', 'Thorns — but something hard is tangled in the roots. A flint and steel!');
          } else if (!S.hasFlint) {
            give(S, 'flint');
            sfx.pickup();
            say(S, 'Wren', 'Flint and steel. With the oil, I can wake the lamp.');
          } else {
            say(S, 'Wren', 'Only thorns now. My hands are glad to be done with it.');
          }
        },
      },
      {
        id: 'sign', x: 790, y: 386, w: 88, h: 130, label: 'Wooden sign',
        click() {
          sfx.click();
          say(S, 'Wren', '"Emberwick Light — half a mile." The lighthouse door is just ahead.');
        },
      },
      {
        id: 'post', x: 458, y: 356, w: 34, h: 160, label: 'Lantern post',
        click() {
          sfx.click();
          say(S, 'Wren', 'A small lantern for the path. It stays dark — the great lamp is the one that matters.');
        },
      },
      {
        id: 'lighthouse', x: 1000, y: 150, w: 100, h: 330, label: 'Lighthouse door', needs: 'key',
        click() {
          if (S.doorOpen) {
            sfx.click();
            goScene(S, 2);
            say(S, 'Wren', 'Up the winding stair, ninety-nine steps to the lamp room.');
            return;
          }
          if (!S.hasKey) {
            sfx.wrong();
            say(S, 'Wren', "Bolted. The keeper's key should open it — if I still had it.");
            return;
          }
          if (useSelected(S, this)) {
            S.doorOpen = true;
            sfx.unlock();
            say(S, 'Wren', 'The bolt slides. The door swings open onto the spiral stair.');
            goScene(S, 2);
          } else {
            say(S, 'Wren', 'Bolted shut. I should use the brass key — select it in my satchel first.');
          }
        },
      },
      {
        id: 'wren', x: 626, y: 470, w: 70, h: 130, label: 'Wren',
        click() {
          sfx.click();
          say(S, 'Wren', currentObjective(S));
        },
      },
      {
        id: 'back', x: 0, y: 470, w: 120, h: 170, label: 'Back to the cottage',
        click() {
          sfx.click();
          goScene(S, 0);
          say(S, 'Wren', 'Back in the warm cottage. The fire is still burning.');
        },
      },
    ];
  }
  // Scene 2 — the lamp room.
  return [
    {
      id: 'lamp', x: 575, y: 210, w: 130, h: 260, label: 'The great lamp',
      click() {
        if (S.lampLit) {
          say(S, 'Wren', 'It burns bright and steady. The beam sweeps the sea — the ships will see it.');
          return;
        }
        if (!S.lampOiled) {
          if (!S.hasOil) {
            sfx.wrong();
            say(S, 'Wren', 'The lamp is dry as bone. I need oil before anything will burn.');
            return;
          }
          if (S.selected === 'oil') {
            S.selected = null;
            S.lampOiled = true;
            S.inventory = S.inventory.filter((i) => i !== 'oil');
            sfx.unlock();
            say(S, 'Wren', 'Oil glugs into the reservoir. Now a spark — the flint and steel.');
            S.objective = currentObjective(S);
          } else {
            say(S, 'Wren', 'The lamp is dry. I should use the oil can — select it in my satchel first.');
          }
          return;
        }
        if (!S.hasFlint) {
          sfx.wrong();
          say(S, 'Wren', 'Oiled and ready, but I have nothing to strike a spark with. Flint — where?');
          return;
        }
        if (S.selected === 'flint') {
          S.selected = null;
          S.lampLit = true;
          S.inventory = S.inventory.filter((i) => i !== 'flint');
          sfx.lit();
          S.winTimer = 1.4;
          say(S, 'Wren', "It's lit! It's lit! The beam is out over the water!");
          S.objective = currentObjective(S);
        } else {
          say(S, 'Wren', 'Oiled and waiting. Strike the flint on it — select the flint and steel first.');
        }
      },
    },
    {
      id: 'logbook', x: 150, y: 420, w: 80, h: 130, label: "Keeper's logbook",
      click() {
        sfx.click();
        say(S, 'Bram', '"Night of the great storm, 1911: the lamp burned, and all seven ships came home."');
      },
    },
    {
      id: 'seawindow', x: 60, y: 60, w: 60, h: 410, label: 'Window to the sea',
      click() {
        sfx.click();
        say(S, 'Wren', 'Out there the sea is black and the ships are blind. Hurry, Wren.');
      },
    },
    {
      id: 'stairs', x: 1150, y: 400, w: 130, h: 140, label: 'Stairs down',
      click() {
        sfx.click();
        goScene(S, 1);
        say(S, 'Wren', 'Down the spiral stair, back out onto the cliff path.');
      },
    },
    {
      id: 'wren', x: 426, y: 470, w: 70, h: 130, label: 'Wren',
      click() {
        sfx.click();
        say(S, 'Wren', currentObjective(S));
      },
    },
  ];
}

function goScene(S, scene) {
  S.scene = scene;
  S.hovered = null;
  S.selected = null;
}

/** Paint the current scene (title and won screens are drawn by main.js). */
export function paintScene(ctx, S, t) {
  if (S.scene === 0) paintCottage(ctx, S, t);
  else if (S.scene === 1) paintCliff(ctx, S, t);
  else paintLampRoom(ctx, S, t);
}

/** Which hotspot, if any, is under canvas point (x, y)? */
export function hotspotAt(S, x, y) {
  if (y > SCENE_H) return null;
  for (const h of hotspotsFor(S)) {
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
