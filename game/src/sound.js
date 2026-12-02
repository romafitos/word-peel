// Tiny WebAudio bleeps — no audio files. Everything is synthesised, so the
// game ships no assets and never touches the network. Silent until the first
// user gesture creates the context (browsers require one); shot mode never
// creates it at all.
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    const audio = ensure();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(gainValue, audio.currentTime + when + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + when + seconds);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + when);
      osc.stop(audio.currentTime + when + seconds + 0.05);
    } catch {
      // Sound is garnish: never break the game.
    }
  }

  return {
    get muted() {
      return muted;
    },
    set muted(value) {
      muted = value;
    },
    peel() {
      tone(660, 0.12, 'sine', 0.12);
      tone(880, 0.14, 'sine', 0.1, 0.06);
    },
    bad() {
      tone(160, 0.22, 'sawtooth', 0.08);
    },
    win() {
      tone(523, 0.14, 'sine', 0.12);
      tone(659, 0.14, 'sine', 0.12, 0.1);
      tone(784, 0.22, 'sine', 0.12, 0.2);
    },
  };
}
