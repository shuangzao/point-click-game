// Tiny WebAudio sound effects for The Lantern of Emberwick. Everything is
// synthesized with oscillators and filtered noise, so the game ships no audio
// files at all. All calls are safe before any user gesture: the context is
// created lazily on the first sound, and every failure is swallowed, so a
// browser without audio can never break the game.
let ctx = null;
let windNodes = null;

function audioContext() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

/** One short sine blip, `freq` Hz, lasting `ms`, at `gain` volume. */
function blip(freq, ms, gain, when = 0) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(amp).connect(ac.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.05);
  } catch {
    // Sound is decoration; never let it stop the game.
  }
}

export const sfx = {
  click() { blip(660, 70, 0.05); },
  hover() { blip(880, 30, 0.015); },
  pickup() { blip(523, 90, 0.07); blip(784, 140, 0.07, 0.08); },
  unlock() { blip(392, 100, 0.07); blip(523, 120, 0.07, 0.09); blip(659, 160, 0.07, 0.18); },
  wrong() { blip(220, 120, 0.05); blip(185, 160, 0.05, 0.1); },
  lit() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 220, 0.08, i * 0.11));
  },
  /** Very quiet looping wind: brown-ish noise through a low-pass filter. */
  startWind() {
    const ac = audioContext();
    if (!ac || windNodes) return;
    try {
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const amp = ac.createGain();
      amp.gain.value = 0.035;
      src.connect(filter).connect(amp).connect(ac.destination);
      src.start();
      windNodes = { src, amp };
    } catch {
      windNodes = null;
    }
  },
};
