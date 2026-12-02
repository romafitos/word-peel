// Keyboard and mouse input. The renderer owns the tile layout; it hands this
// module a `tileAt(x, y)` lookup and a `playArea()` box, so clicks map to tiles.
import { nextRound, peel, startGame, toTitle, useHint, EVENT_PEEL, EVENT_INVALID, EVENT_ROUND_DONE } from './game.js';

export function attachInput(game, canvas, layout, sound) {
  let selected = -1; // tile index under arrow-key selection, -1 when none

  function playEvent(mask) {
    if (!mask) return;
    if (mask & EVENT_INVALID) sound.bad();
    else if (mask & EVENT_ROUND_DONE) sound.win();
    else if (mask & EVENT_PEEL) sound.peel();
  }

  function clickTile(index) {
    if (game.screen !== 'play') return;
    if (game.roundDone) return; // round done: Space moves on
    playEvent(peel(game, index));
    selected = -1;
  }

  function onKey(event) {
    const key = event.key;
    if (key === 'm' || key === 'M') {
      game.muted = !game.muted;
      return;
    }
    if (game.screen === 'title') {
      if (key === ' ' || key === 'Enter') {
        event.preventDefault();
        startGame(game);
        sound.peel();
      }
      return;
    }
    if (game.screen === 'over') {
      if (key === 'r' || key === 'R' || key === ' ' || key === 'Enter') {
        event.preventDefault();
        const fresh = toTitle(game);
        Object.assign(game, fresh);
        startGame(game);
        sound.peel();
      }
      return;
    }
    // Screen is play.
    if (key === ' ') {
      event.preventDefault();
      if (game.roundDone) nextRound(game);
      return;
    }
    if (key === 'h' || key === 'H') {
      useHint(game);
      return;
    }
    if (key === 'r' || key === 'R') {
      const fresh = toTitle(game);
      Object.assign(game, fresh);
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      const n = game.word.length;
      selected = selected < 0 ? 0 : (selected + (key === 'ArrowRight' ? 1 : -1) + n) % n;
      layout.selected = selected;
      return;
    }
    if ((key === 'Enter' || key === 'Backspace') && selected >= 0) {
      event.preventDefault();
      clickTile(selected);
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      const letter = key.toLowerCase();
      const index = game.word.indexOf(letter);
      if (index >= 0) clickTile(index);
    }
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    if (game.screen === 'title') {
      startGame(game);
      sound.peel();
      return;
    }
    if (game.screen === 'over') {
      const fresh = toTitle(game);
      Object.assign(game, fresh);
      startGame(game);
      sound.peel();
      return;
    }
    if (game.roundDone) {
      nextRound(game);
      return;
    }
    const index = layout.tileAt(x, y, game);
    if (index >= 0) clickTile(index);
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);
  return {
    detach() {
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onPointer);
    },
  };
}
