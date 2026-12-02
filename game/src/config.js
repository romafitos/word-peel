// WORD PEEL — every tuning number, colour and start word in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

export const ROUNDS = 3;
export const LIVES_PER_ROUND = 3;
export const FLOOR_LENGTH = 4; // a round ends when the word is peeled to 4 letters
export const HINTS_PER_ROUND = 3;
export const HINT_COST = 10;
export const ROUND_COMPLETE_BONUS = 50;
export const FORK_BONUS = 15; // peeling a word that had 2+ valid peels
export const GOLDEN_MULTIPLIER = 2; // peeling the golden letter doubles the peel

// Start words, vetted offline (32): every one peels in 2-4 clean steps to a
// common 4-letter word, stepping only through frequent words, and every step
// offers 1-5 valid peels in the full set (avg 2.5) — real choices, not a
// single forced path. No proper names, no slang, no fragments.
export const START_WORDS = [
  'bridges', // bridges > bridge > ridge > ride
  'closest', // closest > closes > close > lose
  'drivers', // drivers > drives > drive > dive
  'healthy', // healthy > health > heath > heat
  'markers', // markers > makers > makes > make
  'planets', // planets > plants > plans > plan
  'pleased', // pleased > please > lease > ease
  'rangers', // rangers > ranges > range > rage
  'streams', // streams > stream > steam > team
  'stripes', // stripes > strips > trips > tips
  'tablets', // tablets > tables > tales > tale
  'brands', // brands > bands > band
  'chairs', // chairs > chair > hair
  'trains', // trains > train > rain
  'worlds', // worlds > words > word
  'praise', // praise > raise > rise
  'spaces', // spaces > space > pace
  'sports', // sports > ports > port
  'solved', // solved > solve > sole
  'stable', // stable > table > able
  'stages', // stages > stage > sage
  'stands', // stands > stand > sand
  'switch', // switch > witch > with
  'thanks', // thanks > tanks > tank
  'things', // things > thing > thin
  'voices', // voices > voice > vice
  'wheels', // wheels > wheel > heel
  'breach', // breach > reach > each
  'covers', // covers > cover > over
  'chosen', // chosen > chose > hose
  'started', // started > stated > state > stat
  'framed', // framed > frame > fame
];

// Points for peeling to a word of length n (before golden/fork bonuses).
export function peelPoints(length) {
  return 10 * length;
}

export const PALETTE = {
  backdrop: '#171a26',
  backdropTop: '#1e2233',
  panel: '#232839',
  panelEdge: '#39415e',
  tile: '#f4ead8',
  tileEdge: '#c9b98f',
  tileText: '#23222b',
  golden: '#f2c94c',
  goldenEdge: '#b98a1d',
  peeled: '#5b6b8c',
  text: '#f2f0e6',
  muted: '#9aa3b8',
  accent: '#7ee2a8',
  danger: '#e5534b',
  dangerSoft: '#ff8a80',
  hint: '#8fd3ff',
  bannerGood: '#7ee2a8',
  bannerBad: '#ff8a80',
  trailWord: '#c8d2e8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-peel.best';
