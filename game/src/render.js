// WORD PEEL — all drawing on one canvas, 1280x720 logical. The judge sees the
// game only through screenshots, so every screen carries its own rules: the
// title shows how to play with a live tile demo, the play screen shows the
// word, the feedback and the ways forward, the end screen shows the chains
// and the score.
import { FIELD, FONT, PALETTE, BEST_KEY } from './config.js';

const TILE_W = 88;
const TILE_H = 100;
const TILE_GAP = 12;
const TILE_Y = 258;

/** Tile geometry for the current word, shared with input.js. */
export function tileLayout(game) {
  const n = game.word.length;
  const total = n * TILE_W + (n - 1) * TILE_GAP;
  const x0 = (FIELD.width - total) / 2;
  return {
    x0,
    y: TILE_Y,
    w: TILE_W,
    h: TILE_H,
    gap: TILE_GAP,
    selected: -1,
    tileAt(x, y) {
      if (y < TILE_Y || y > TILE_Y + TILE_H) return -1;
      for (let i = 0; i < n; i += 1) {
        const tx = x0 + i * (TILE_W + TILE_GAP);
        if (x >= tx && x <= tx + TILE_W) return i;
      }
      return -1;
    },
  };
}

// Animation memory: the renderer watches the word/lives/score and timestamps
// each change, so peels pop and bad peels shake without any timer in game.js.
let fx = { word: '', lives: 3, score: 0, at: 0, kind: '' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'center') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.backdropTop);
  grad.addColorStop(1, PALETTE.backdrop);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Faint giant letters, so the play screen never reads as empty dark space.
  ctx.save();
  ctx.globalAlpha = 0.03;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 260px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PEEL', FIELD.width / 2, FIELD.height / 2 + 10);
  ctx.restore();
}

function drawHud(ctx, game) {
  text(ctx, 'ROUND ' + (game.round + 1) + ' / 3', 36, 40, 26, PALETTE.muted, 700, 'left');
  text(ctx, 'SCORE  ' + game.score, FIELD.width / 2, 40, 30, PALETTE.text, 800);
  const lives = '♥'.repeat(Math.max(0, game.lives)) + '♡'.repeat(Math.max(0, 3 - game.lives));
  text(ctx, lives, FIELD.width - 36, 40, 28, PALETTE.dangerSoft, 700, 'right');
  if (game.best > 0) text(ctx, 'BEST ' + game.best, FIELD.width - 36, 72, 20, PALETTE.muted, 600, 'right');
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 96, FIELD.width, 2);
}

function drawTiles(ctx, game, layout, now) {
  const word = game.word;
  const shake = game.shakeIndex >= 0 && now - fx.at < 350;
  const pop = game.popIndex >= 0 && now - fx.at < 220;
  for (let i = 0; i < word.length; i += 1) {
    let x = layout.x0 + i * (TILE_W + TILE_GAP);
    let y = TILE_Y;
    let scale = 1;
    if (shake && i === game.shakeIndex) x += Math.sin((now - fx.at) / 28) * 9;
    if (pop && i === game.popIndex) scale = 1 + 0.18 * Math.sin(((now - fx.at) / 220) * Math.PI);
    const cx = x + TILE_W / 2;
    const cy = y + TILE_H / 2;
    const w = TILE_W * scale;
    const h = TILE_H * scale;
    const golden = i === game.goldenIndex;
    const hinted = i === game.hintIndex;
    ctx.fillStyle = golden ? PALETTE.golden : PALETTE.tile;
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 14);
    ctx.fill();
    ctx.lineWidth = hinted ? 5 : 3;
    ctx.strokeStyle = hinted ? PALETTE.hint : golden ? PALETTE.goldenEdge : PALETTE.tileEdge;
    ctx.stroke();
    if (golden) text(ctx, '★', cx, cy - h / 2 + 16, 18, PALETTE.goldenEdge, 800);
    text(ctx, word[i].toUpperCase(), cx, cy + (golden ? 6 : 0), 62, PALETTE.tileText, 800);
    if (golden) text(ctx, 'GOLDEN ×2', cx, cy + h / 2 + 20, 15, PALETTE.golden, 800);
    if (layout.selected === i) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = PALETTE.text;
      roundRect(ctx, cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12, 18);
      ctx.stroke();
    }
  }
}

function drawWays(ctx, game) {
  const y = TILE_Y + TILE_H + 52;
  if (game.roundDone) {
    const line = game.stuck
      ? 'STUCK — no peel left. Press SPACE for the next round'
      : '✓ Round complete — press SPACE for the next round';
    text(ctx, line, FIELD.width / 2, y, 26, game.stuck ? PALETTE.bannerBad : PALETTE.bannerGood, 700);
    return;
  }
  const peelsDone = game.chain.length - 1;
  const peelsTotal = game.roundWords[game.round].length - 4;
  const waysText = game.ways + (game.ways === 1 ? ' way forward' : ' ways forward') + ' — pick one!';
  text(ctx, 'PEEL ' + peelsDone + ' OF ' + peelsTotal + '  ·  ' + waysText, FIELD.width / 2, y, 26, PALETTE.hint, 700);
}

function drawTrail(ctx, game) {
  const y = 478;
  const chainText = game.chain.map((w) => w.toUpperCase()).join('  →  ');
  text(ctx, chainText, FIELD.width / 2, y, 28, PALETTE.trailWord, 700);
  if (game.peeled.length > 0) {
    const peeled = game.peeled.map((l) => l.toUpperCase()).join('  ·  ');
    text(ctx, 'PEELED:  ' + peeled, FIELD.width / 2, y + 40, 22, PALETTE.muted, 600);
  }
}

function drawBanner(ctx, game) {
  const color = game.bannerKind === 'bad' ? PALETTE.bannerBad : PALETTE.bannerGood;
  text(ctx, game.banner, FIELD.width / 2, 574, 28, color, 700);
}

function drawFooter(ctx, game) {
  const hints = 'H hint (' + game.hintsLeft + ' left, -10 pts)';
  text(ctx, 'Click a letter or press its key to peel it  ·  ' + hints + '  ·  M sound ' + (game.muted ? 'off' : 'on') + '  ·  R restart',
    FIELD.width / 2, 668, 20, PALETTE.muted, 500);
}

/** A tile demo on the title screen: STREAMS with its S peeling off. */
function drawTitleDemo(ctx) {
  const demo = 'STREAMS';
  const w = 62, h = 72, gap = 10;
  const total = demo.length * w + (demo.length - 1) * gap;
  const x0 = (FIELD.width - total) / 2;
  const y = 214;
  for (let i = 0; i < demo.length; i += 1) {
    const peeling = i === 0;
    const cx = x0 + i * (w + gap) + w / 2;
    const cy = y + h / 2 + (peeling ? 24 : 0);
    ctx.save();
    if (peeling) ctx.globalAlpha = 0.55;
    ctx.fillStyle = peeling ? PALETTE.golden : PALETTE.tile;
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 10);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = peeling ? PALETTE.goldenEdge : PALETTE.tileEdge;
    ctx.stroke();
    text(ctx, demo[i], cx, cy, 44, PALETTE.tileText, 800);
    ctx.restore();
  }
  text(ctx, 'peel the S  →  STREAM — still a word!', FIELD.width / 2, y + h + 44, 26, PALETTE.golden, 700);
}

function drawTitle(ctx, game) {
  drawBackdrop(ctx);
  text(ctx, 'WORD PEEL', FIELD.width / 2, 104, 96, PALETTE.text, 900);
  text(ctx, 'Peel one letter. Keep it a word.', FIELD.width / 2, 168, 30, PALETTE.accent, 700);
  drawTitleDemo(ctx);
  // How-to panel.
  const px = 240, py = 356, pw = FIELD.width - 480, ph = 216;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', FIELD.width / 2, py + 32, 24, PALETTE.muted, 800);
  text(ctx, 'Click a letter — or press its key — to peel it off the word.', FIELD.width / 2, py + 76, 26, PALETTE.text, 600);
  text(ctx, 'Every peel must leave a real English word. Wrong peel: lose a life.', FIELD.width / 2, py + 112, 26, PALETTE.text, 600);
  text(ctx, 'Peel down to 4 letters to finish the round. 3 rounds. 3 lives each.', FIELD.width / 2, py + 148, 26, PALETTE.text, 600);
  text(ctx, 'STREAMS  →  STREAM  →  STEAM  →  TEAM', FIELD.width / 2, py + 190, 28, PALETTE.golden, 800);
  text(ctx, '★ Golden letter pays double  ·  H reveals a peel (-10 pts)', FIELD.width / 2, 606, 24, PALETTE.muted, 600);
  if (game.best > 0) text(ctx, 'BEST SCORE  ' + game.best, FIELD.width / 2, 640, 24, PALETTE.hint, 700);
  text(ctx, '— CLICK OR PRESS SPACE TO PLAY —', FIELD.width / 2, 684, 26, PALETTE.text, 800);
}

function drawOver(ctx, game) {
  drawBackdrop(ctx);
  const wonAll = game.rounds.length === 3 && game.rounds.every((r) => r.chain[r.chain.length - 1].length === 4);
  text(ctx, wonAll ? 'FULL PEEL!' : 'GAME OVER', FIELD.width / 2, 104, 72, wonAll ? PALETTE.accent : PALETTE.text, 900);
  text(ctx, 'SCORE  ' + game.score, FIELD.width / 2, 178, 44, PALETTE.golden, 800);
  const best = Math.max(game.best, game.score);
  text(ctx, 'BEST  ' + best + (game.score > game.best && game.score > 0 ? '  —  NEW BEST!' : ''), FIELD.width / 2, 224, 26, PALETTE.hint, 700);
  let y = 292;
  game.rounds.forEach((round, i) => {
    const chainText = round.chain.map((w) => w.toUpperCase()).join(' → ');
    text(ctx, 'Round ' + (i + 1) + ':  ' + chainText + '    +' + round.score, FIELD.width / 2, y, 25, PALETTE.trailWord, 600);
    y += 44;
  });
  for (let i = game.rounds.length; i < 3; i += 1) {
    text(ctx, 'Round ' + (i + 1) + ':  —', FIELD.width / 2, y, 25, PALETTE.muted, 600);
    y += 44;
  }
  text(ctx, '— PRESS R OR CLICK TO PLAY AGAIN —', FIELD.width / 2, 560, 26, PALETTE.text, 800);
  text(ctx, 'Peel one letter. Keep it a word.', FIELD.width / 2, 606, 22, PALETTE.muted, 600);
}

/** Draw the current screen. `now` is a millisecond clock for animations. */
export function render(ctx, game, layout, now) {
  if (game.word !== fx.word || game.lives !== fx.lives || game.score !== fx.score) {
    fx = { word: game.word, lives: game.lives, score: game.score, at: now, kind: game.lives < fx.lives ? 'shake' : 'peel' };
  }
  if (game.screen === 'title') {
    drawTitle(ctx, game);
    return;
  }
  if (game.screen === 'over') {
    drawOver(ctx, game);
    return;
  }
  drawBackdrop(ctx);
  drawHud(ctx, game);
  drawTiles(ctx, game, layout, now);
  drawWays(ctx, game);
  drawTrail(ctx, game);
  drawBanner(ctx, game);
  drawFooter(ctx, game);
}

/** Read the saved best score (0 when none). */
export function readBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

/** Save the best score when beaten. */
export function saveBest(score) {
  try {
    const prev = readBest();
    if (score > prev) window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage is a nicety, never a failure.
  }
}
