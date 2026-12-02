// WORD PEEL — the rules, the state machine and the scoring. No drawing here;
// render.js reads this state, input.js drives these functions.
import {
  FLOOR_LENGTH,
  GOLDEN_MULTIPLIER,
  HINTS_PER_ROUND,
  HINT_COST,
  LIVES_PER_ROUND,
  ROUNDS,
  ROUND_COMPLETE_BONUS,
  FORK_BONUS,
  START_WORDS,
  peelPoints,
} from './config.js';
import { bestChain, isValidPeel, validPeelIndices } from './words.js';
import { createRandom, pickDistinct } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_PEEL = 1; // a letter peeled to a valid word
export const EVENT_INVALID = 2; // peeled to a non-word: a life is lost
export const EVENT_ROUND_DONE = 4; // word reached the floor, or no way forward
export const EVENT_GAME_OVER = 8; // no lives left, or all rounds done

/**
 * A fresh game. `sets` is { valid, common } from loadDictionary, `seed` picks
 * the round words and the golden letters. `best` is the saved best score.
 */
export function createGame(sets, seed, best) {
  const random = createRandom(seed);
  const starts = pickDistinct(
    START_WORDS.filter((w) => sets.valid.has(w) && sets.common.has(w)),
    ROUNDS,
    random,
  );
  return {
    valid: sets.valid,
    common: sets.common,
    seed,
    screen: SCREEN_TITLE,
    round: 0, // 0-based; the round in progress
    roundWords: starts,
    word: starts[0] || 'streams',
    peeled: [], // peeled letters in order, this round
    chain: [starts[0] || 'streams'], // words this round, start first
    lives: LIVES_PER_ROUND,
    score: 0,
    best: best || 0,
    hintsLeft: HINTS_PER_ROUND,
    hintIndex: -1, // tile index the hint lights up, -1 when none
    goldenIndex: Math.floor(random() * (starts[0] || 'streams').length),
    ways: 0, // valid peels from the current word
    roundDone: false, // this round is finished (floor reached or stuck)
    stuck: false, // finished because no valid peel was left
    banner: '', // feedback line shown under the tiles
    bannerKind: 'good',
    shakeIndex: -1, // tile index shaking after an invalid peel
    popIndex: -1, // tile index popping after a valid peel
    rounds: [], // finished rounds: { word, chain, score }
    roundScore: 0,
    muted: false,
  };
}

/** Recompute the "ways forward" count for the current word. */
export function refreshWays(game) {
  game.ways = validPeelIndices(game.word, game.valid, FLOOR_LENGTH).length;
  return game.ways;
}

/** Start round `index` (0-based): fresh word, lives, hints and golden letter. */
export function startRound(game, index, random) {
  game.round = index;
  game.word = game.roundWords[index];
  game.chain = [game.word];
  game.peeled = [];
  game.lives = LIVES_PER_ROUND;
  game.hintsLeft = HINTS_PER_ROUND;
  game.hintIndex = -1;
  game.goldenIndex = Math.floor(random() * game.word.length);
  game.roundScore = 0;
  game.roundDone = false;
  game.stuck = false;
  game.banner = 'Round ' + (index + 1) + ': peel ' + game.word.toUpperCase() + ' down to 4 letters';
  game.bannerKind = 'good';
  game.shakeIndex = -1;
  game.popIndex = -1;
  refreshWays(game);
}

/** Begin the game from the title screen. */
export function startGame(game) {
  const random = createRandom(game.seed + 977);
  startRound(game, 0, random);
  game.screen = SCREEN_PLAY;
  game.score = 0;
  game.rounds = [];
}

/** Finish the current round and move on (or end the game after round 3). */
function finishRound(game, stuck, event) {
  game.roundDone = true;
  game.stuck = stuck;
  game.rounds.push({ start: game.roundWords[game.round], chain: game.chain.slice(), score: game.roundScore });
  if (game.round + 1 >= ROUNDS) {
    game.screen = SCREEN_OVER;
    return event | EVENT_GAME_OVER;
  }
  return event;
}

/**
 * Peel the letter at `index` off the current word.
 * Returns an event mask; the caller plays sounds off it.
 */
export function peel(game, index) {
  if (game.screen !== SCREEN_PLAY) return EVENT_NONE;
  if (index < 0 || index >= game.word.length) return EVENT_NONE;
  if (game.roundDone) {
    // Round already done: the word is finished, Space moves on. Never let a
    // click here cost a life.
    game.banner = 'Round done — press SPACE for the next round';
    game.bannerKind = 'good';
    return EVENT_NONE;
  }
  game.popIndex = -1;
  game.shakeIndex = -1;
  game.hintIndex = -1;
  const waysBefore = validPeelIndices(game.word, game.valid, FLOOR_LENGTH).length;
  const letter = game.word[index];
  if (!isValidPeel(game.word, index, game.valid, FLOOR_LENGTH)) {
    game.lives -= 1;
    game.shakeIndex = index;
    game.banner = '"' + (game.word.slice(0, index) + game.word.slice(index + 1)).toUpperCase() + '" is not a word — ' +
      (game.lives > 0 ? game.lives + (game.lives === 1 ? ' life' : ' lives') + ' left' : 'no lives left');
    game.bannerKind = 'bad';
    if (game.lives <= 0) {
      game.rounds.push({ start: game.roundWords[game.round], chain: game.chain.slice(), score: game.roundScore });
      game.screen = SCREEN_OVER;
      return EVENT_INVALID | EVENT_GAME_OVER;
    }
    return EVENT_INVALID;
  }
  const rest = game.word.slice(0, index) + game.word.slice(index + 1);
  let points = peelPoints(rest.length);
  let note = '';
  if (index === game.goldenIndex) {
    points *= GOLDEN_MULTIPLIER;
    note = ' GOLDEN x2!';
  }
  if (waysBefore >= 2) {
    points += FORK_BONUS;
    note += ' (fork +15)';
  }
  game.peeled.push(letter);
  game.chain.push(rest);
  game.word = rest;
  game.score += points;
  game.roundScore += points;
  game.popIndex = index;
  game.banner = rest.toUpperCase() + ' is a word! +' + points + note;
  game.bannerKind = 'good';
  if (rest.length === FLOOR_LENGTH) {
    game.score += ROUND_COMPLETE_BONUS;
    game.roundScore += ROUND_COMPLETE_BONUS;
    game.banner = 'CLEAN PEEL! ' + rest.toUpperCase() + ' reached — round done, +' + ROUND_COMPLETE_BONUS;
    return finishRound(game, false, EVENT_PEEL | EVENT_ROUND_DONE);
  }
  // Golden letter moves to a random remaining tile each peel.
  const random = createRandom(game.seed + game.score + game.word.length * 31);
  game.goldenIndex = Math.floor(random() * game.word.length);
  refreshWays(game);
  if (game.ways === 0) {
    // A real word with nowhere to go: the round ends stuck, not by bleeding
    // lives on forced bad guesses.
    game.banner = 'STUCK — no peel left from ' + rest.toUpperCase() + '. Round over.';
    game.bannerKind = 'bad';
    return finishRound(game, true, EVENT_PEEL | EVENT_ROUND_DONE);
  }
  return EVENT_PEEL;
}

/** Advance to the next round after a round completes (Space / click). */
export function nextRound(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (!game.roundDone) return false;
  const random = createRandom(game.seed + 500 + game.round);
  startRound(game, game.round + 1, random);
  return true;
}

/** Spend a hint: light up one valid peel tile. Costs points. */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.roundDone) return false;
  if (game.hintsLeft <= 0) {
    game.banner = 'No hints left this round';
    game.bannerKind = 'bad';
    return false;
  }
  const chain = bestChain(game.word, game.common, FLOOR_LENGTH);
  if (chain.length < 2) return false;
  const target = chain[1];
  for (let i = 0; i < game.word.length; i += 1) {
    if (game.word.slice(0, i) + game.word.slice(i + 1) === target) {
      game.hintIndex = i;
      break;
    }
  }
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - HINT_COST);
  game.banner = 'Hint: peel the glowing letter (-' + HINT_COST + ' pts)';
  game.bannerKind = 'good';
  return true;
}

/** Reset to the title screen, keeping the best score. */
export function toTitle(game) {
  const best = Math.max(game.best, game.score);
  const fresh = createGame({ valid: game.valid, common: game.common }, game.seed, best);
  fresh.muted = game.muted;
  return fresh;
}
