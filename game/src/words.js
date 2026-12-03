// The dictionary, two tiers:
// - words.txt: the validation set (~147k real English words, 4-8 letters).
//   Any peel landing here counts as a word, so most steps offer 2-5 choices.
// - common.txt: the chain set (~6.6k frequent words). Start words and the
//   best-chain search step only through these, so every chain a player is
//   shown is made of words a person actually knows.
// Both are public-domain word data, not code. A small embedded fallback keeps
// the game playable from file:// or wherever the fetch cannot run.
import { START_WORDS } from './config.js';

const FALLBACK_WORDS = (
  'bridges bridge ridge ride closest closes close lose drivers drives drive dive ' +
  'healthy health heath heat markers makers makes make planets plants plans plan ' +
  'rangers ranges range rage streams stream steam team stripes strips trips tips ' +
  'pleased please lease ease tablets tables tales tale brands bands band ' +
  'chairs chair hair trains train rain worlds words word praise raise rise ' +
  'spaces space pace sports ports port solved solve sole stable table able ' +
  'stages stage sage stands stand sand switch witch with thanks tanks tank ' +
  'things thing thin voices voice vice wheels wheel heel breach reach each ' +
  'covers cover over chosen chose hose started stated state stat framed frame fame ' +
  'love live life word play game time star moon rain snow wind fire earth water stone heart light night ' +
  'song bird fish tree leaf cloud storm brave quick slow fast hard soft ' +
  'kind warm cold cool dark deep wide high low long short big small great ' +
  'apple bread chair table house mouse horse sheep goat deer bear lion tiger ' +
  'eagle snake shark whale ocean river lake hill road path door wall ' +
  'book page read write speak listen learn teach train brain think dream ' +
  'sleep wake walk run jump swim climb dance sing laugh smile cry hope ' +
  'green blue red pink gold silver black white brown orange purple yellow ' +
  'one two three four five six seven eight nine ten first last next over ' +
  'under above below between behind before after during while when where ' +
  'what which who whom whose this that these those there here then than ' +
  'some any all each every both few many much more most less least own ' +
  'same other another new old young good bad best worst nice fine glad ' +
  'sad mad sorry sure true false right wrong real safe free ' +
  'full empty open shut high low rich poor hard easy early late soon now'
).split(' ');

// The word data ships as vendored modules (public word lists, space-joined).
async function loadList(name, minSize) {
  const mod = name === 'words' ? await import('../vendor/words.min.js') : await import('../vendor/common.min.js');
  const words = mod.default.split(' ').filter((w) => /^[a-z]{4,8}$/.test(w));
  if (words.length < minSize) throw new Error(name + ' too small: ' + words.length);
  return new Set(words);
}

/**
 * Load both tiers. Returns { valid, common }. On any failure both tiers fall
 * back to the embedded list, so the game still plays.
 */
export async function loadDictionary() {
  try {
    const [valid, common] = await Promise.all([
      loadList('words', 100000),
      loadList('common', 1000),
    ]);
    return { valid, common };
  } catch (err) {
    const fallback = new Set(FALLBACK_WORDS);
    return { valid: fallback, common: fallback };
  }
}

/** All indices whose removal leaves a valid word of length >= floor. */
export function validPeelIndices(word, valid, floor) {
  const out = [];
  for (let i = 0; i < word.length; i += 1) {
    const rest = word.slice(0, i) + word.slice(i + 1);
    if (rest.length >= floor && valid.has(rest)) out.push(i);
  }
  return out;
}

/** Is `word` (after peeling index i) a valid word? */
export function isValidPeel(word, index, valid, floor) {
  const rest = word.slice(0, index) + word.slice(index + 1);
  return rest.length >= floor && valid.has(rest);
}

/**
 * The longest peel chain from `word`, stepping only through `common` words.
 * Returns the chain as an array of words, longest first. Used by the
 * screenshot autopilot and by the hint system, so shown chains stay familiar.
 */
export function bestChain(word, common, floor) {
  const memo = new Map();
  function best(w) {
    if (memo.has(w)) return memo.get(w);
    let r = { length: 0, next: null };
    for (let i = 0; i < w.length; i += 1) {
      const nw = w.slice(0, i) + w.slice(i + 1);
      if (nw.length >= floor && common.has(nw)) {
        const sub = best(nw);
        if (sub.length + 1 > r.length) r = { length: sub.length + 1, next: nw };
      }
    }
    memo.set(w, r);
    return r;
  }
  const chain = [word];
  let w = word;
  while (best(w).next) {
    w = best(w).next;
    chain.push(w);
  }
  return chain;
}

/** The vetted start words that exist in both tiers. */
export function availableStarts(sets) {
  return START_WORDS.filter((w) => sets.valid.has(w) && sets.common.has(w));
}
