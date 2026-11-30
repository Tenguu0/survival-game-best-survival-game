// Emberfall Vale — tiny synthesized sounds: no audio files, just a WebAudio
// oscillator, so the game stays offline and self-contained. M toggles mute.
export function createSound() {
  let audio = null;
  let muted = false;

  function context() {
    if (!audio) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = context();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    chop() {
      blip(180, 0.08, 'square', 0.08, 90);
    },
    pickup() {
      blip(660, 0.12, 'sine', 0.1, 990);
    },
    build() {
      blip(220, 0.16, 'triangle', 0.12, 440);
    },
    hit() {
      blip(140, 0.12, 'sawtooth', 0.12, 60);
    },
    hurt() {
      blip(320, 0.25, 'sawtooth', 0.14, 110);
    },
    eat() {
      blip(520, 0.1, 'sine', 0.09, 700);
    },
    night() {
      blip(98, 0.6, 'sine', 0.1, 65);
    },
    win() {
      blip(523, 0.18, 'triangle', 0.12);
      setTimeout(() => blip(659, 0.18, 'triangle', 0.12), 160);
      setTimeout(() => blip(784, 0.3, 'triangle', 0.12), 320);
    },
  };
}
