// Lumen Reef — bootstrap and frame loop. One job: own the canvas, the
// clock and the screen transitions; the world simulates, the renderer draws.
import { VIEW_H, VIEW_W } from './config.js';
import { ReefAudio } from './audio.js';
import { ReefInput } from './input.js';
import { ReefRenderer } from './render.js';
import { stageShot } from './shots.js';
import { ReefWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;

const world = new ReefWorld(seed);
const renderer = new ReefRenderer(seed);
const input = new ReefInput(canvas);
const audio = new ReefAudio();

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let shotStaged = false;

function announce(text) {
  if (status) status.textContent = text;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  // --- menu keys, consumed once per press ---
  if (input.wasPressed('Enter')) {
    audio.ensure();
    if (world.screen === 'title') {
      world.startGame(audio);
      announce('Diving in — eat the glowing motes');
    }
  }
  if (input.wasPressed('KeyR')) {
    audio.ensure();
    if (world.screen === 'over') {
      world.startGame(audio);
      announce('New dive — good luck');
    }
  }
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    if (world.screen === 'play') world.paused = !world.paused;
  }
  if (input.wasPressed('KeyM')) {
    audio.ensure();
    announce(audio.toggleMute() ? 'Sound muted' : 'Sound on');
  }
  if (input.wasPressed('Space') && world.screen === 'title') {
    audio.ensure();
    world.startGame(audio);
  }
  // Click starts from title / restarts from game over (only consumed there,
  // so a click mid-play still reaches the dash below).
  if ((world.screen === 'title' || world.screen === 'over') && input.consumeDash()) {
    audio.ensure();
    world.startGame(audio);
  }
  const dash = world.screen === 'play' ? input.consumeDash() : false;
  input.consumePressed();

  // --- fixed-step simulation ---
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 5) {
    world.step(STEP, input.keyVector(), input.mouse, dash && guard === 0, audio);
    acc -= STEP;
    guard += 1;
  }
  if (guard === 5) acc = 0;

  renderer.draw(ctx, world, world.screen, 0);

  // --- screenshot staging (?shot=cover|play|danger|over) ---
  const shot = params.get('shot');
  if (shot && !shotStaged) {
    shotStaged = true;
    stageShot(shot, world, audio);
    renderer.draw(ctx, world, world.screen, 0);
    window.__shotReady = true;
  }

  requestAnimationFrame(frame);
}

// Exposed for playtests and the screenshot driver: the live game object.
window.__lumenReef = { world, renderer, input, audio };
window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message)));

requestAnimationFrame(frame);
