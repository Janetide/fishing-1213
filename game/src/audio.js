// Lantern Bay — sound: a few synthesized blips from the Web Audio API.
// No audio files, no network: every sound is an oscillator shaped in code.

export function createAudio() {
  let ctx = null;
  let unlocked = false;

  function ensure() {
    if (!ctx) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        ctx = new AudioContext();
      } catch {
        return null;
      }
    }
    return ctx;
  }

  function blip(freq, dur, type, gain) {
    const ac = ensure();
    if (!ac || !unlocked) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(gain, ac.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish; a failure here never breaks the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      unlocked = true;
    },
    splash() {
      blip(220, 0.18, 'sine', 0.12);
    },
    nibble() {
      blip(520, 0.08, 'triangle', 0.08);
    },
    tug() {
      blip(880, 0.25, 'square', 0.1);
      setTimeout(() => blip(1170, 0.2, 'square', 0.08), 90);
    },
    reel() {
      blip(340, 0.05, 'sine', 0.04);
    },
    snap() {
      blip(140, 0.4, 'sawtooth', 0.14);
    },
    caught() {
      blip(523, 0.12, 'triangle', 0.1);
      setTimeout(() => blip(659, 0.12, 'triangle', 0.1), 110);
      setTimeout(() => blip(784, 0.22, 'triangle', 0.12), 220);
    },
    coin() {
      blip(990, 0.1, 'sine', 0.09);
      setTimeout(() => blip(1320, 0.16, 'sine', 0.09), 80);
    },
  };
}
