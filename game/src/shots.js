// The screenshot scenes behind ?shot=start|play|bad|end. Each one plays the
// real rules forward from a fresh game for a fixed number of steps, so the
// frame is what a short game really looks like and the same seed always gives
// the same frame. No timers, no animation clock: staging is fully synchronous.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createGame, nextRound, peel, startGame } from './game.js';
import { bestChain, validPeelIndices } from './words.js';
import { FLOOR_LENGTH } from './config.js';

/** The index of the peel that follows the best chain from the current word. */
function bestPeelIndex(game) {
  const chain = bestChain(game.word, game.common, FLOOR_LENGTH);
  if (chain.length < 2) return -1;
  const target = chain[1];
  for (let i = 0; i < game.word.length; i += 1) {
    if (game.word.slice(0, i) + game.word.slice(i + 1) === target) return i;
  }
  return -1;
}

/** The first index whose peel is invalid (for the bad-peel scene's lost life). */
function firstInvalidIndex(game) {
  const valid = new Set(validPeelIndices(game.word, game.valid, FLOOR_LENGTH));
  for (let i = 0; i < game.word.length; i += 1) {
    if (!valid.has(i)) return i;
  }
  return -1;
}

/** Peel along the best chain until the word reaches the floor (or gets stuck). */
function playRoundPerfect(game) {
  let guard = 0;
  while (!game.roundDone && guard < 12) {
    const index = bestPeelIndex(game);
    if (index < 0) break;
    peel(game, index);
    guard += 1;
  }
}

/**
 * Set `game` to the named scene (start, play, bad or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'bad' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  startGame(game);
  if (name === 'play') {
    // Two perfect peels: a round in progress, score on the board, a trail.
    for (let step = 0; step < 2; step += 1) {
      const index = bestPeelIndex(game);
      if (index < 0) break;
      peel(game, index);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'bad') {
    // One perfect peel, then one wrong peel: the tile shakes red, the banner
    // says why, and a heart is gone. The fail state, on camera.
    const index = bestPeelIndex(game);
    if (index >= 0) peel(game, index);
    const bad = firstInvalidIndex(game);
    if (bad >= 0) peel(game, bad);
    return { screen: SCREEN_PLAY };
  }
  // End: a full game. Round 1 perfect; round 2 burns two lives on bad peels
  // first, like a hurried player; round 3 perfect. The over screen shows it.
  playRoundPerfect(game);
  nextRound(game);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const bad = firstInvalidIndex(game);
    if (bad < 0) break;
    peel(game, bad);
  }
  playRoundPerfect(game);
  nextRound(game);
  playRoundPerfect(game);
  return { screen: game.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}

/** A fresh game for a shot: the same seed always picks the same round words. */
export function gameForShot(sets, seed, best) {
  return createGame(sets, seed, best);
}
