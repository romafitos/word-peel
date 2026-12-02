// WORD PEEL — boot, frame loop and screenshot mode. The game runs on one
// canvas at a fixed 1280x720 logical size, scaled to the window. With
// ?shot=start|play|end&seed=N the page stages that scene once and stops, so a
// screenshot is the same frame every time.
import { FIELD } from './config.js';
import { createGame } from './game.js';
import { loadDictionary } from './words.js';
import { render, tileLayout, readBest, saveBest } from './render.js';
import { attachInput } from './input.js';
import { createSound } from './sound.js';
import { gameForShot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = Math.floor(FIELD.width * scale) + 'px';
  canvas.style.height = Math.floor(FIELD.height * scale) + 'px';
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const sound = createSound();
let game = null;
let layout = null;

function describe(game) {
  if (game.screen === 'title') return 'Word Peel. Peel one letter. Keep it a word. Press Space to play.';
  if (game.screen === 'over') return 'Game over. Score ' + game.score + '. Press R to play again.';
  return 'Round ' + (game.round + 1) + ' of 3. Word: ' + game.word.split('').join(' ') +
    '. Score ' + game.score + '. ' + game.lives + ' lives. ' + game.banner;
}

async function boot() {
  const sets = await loadDictionary();
  const best = readBest();
  if (shot) {
    // Screenshot mode: stage the scene once, draw one frozen frame, stop.
    // Rendered twice: the first pass timestamps the animations, the second
    // catches a mid-shake frame, so a bad peel visibly shakes in the shot.
    game = gameForShot(sets, seed, best);
    const staged = stageShot(shot, game);
    game.screen = staged.screen;
    layout = tileLayout(game);
    render(ctx, game, layout, 5000);
    render(ctx, game, layout, 5070);
    document.title = 'Word Peel — ' + shot;
    return;
  }
  game = createGame(sets, seed, best);
  layout = tileLayout(game);
  attachInput(game, canvas, layout, sound);
  let lastSaved = 0;
  function frame(now) {
    layout = tileLayout(game);
    render(ctx, game, layout, now);
    if (game.screen === 'over' && game.score > lastSaved) {
      saveBest(game.score);
      lastSaved = game.score;
    }
    const line = describe(game);
    if (status.textContent !== line) status.textContent = line;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
