// All sound is synthesised after the first gesture: no files, no network, no autoplay. Short
// envelopes on oscillators and filtered noise give the snap, the chomp, the shell crack, the bee
// sting and the pollination chime their own character.

export function createAudio() {
  let context = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.34;
      master.connect(context.destination);
      const length = Math.floor(context.sampleRate * 0.5);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
    } catch {
      context = null;
      master = null;
    }
    return context;
  }

  function tone(frequency, duration, options = {}) {
    const audio = ensure();
    if (!audio || muted) return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = options.type ?? 'triangle';
    oscillator.frequency.setValueAtTime(frequency, now);
    if (options.slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(24, options.slide), now + duration);
    const peak = options.gain ?? 0.14;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  function noise(duration, options = {}) {
    const audio = ensure();
    if (!audio || muted || !noiseBuffer) return;
    const now = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = options.filter ?? 'bandpass';
    filter.frequency.setValueAtTime(options.frequency ?? 1200, now);
    if (options.slide) filter.frequency.exponentialRampToValueAtTime(Math.max(80, options.slide), now + duration);
    filter.Q.value = options.q ?? 0.9;
    const gain = audio.createGain();
    const peak = options.gain ?? 0.1;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  function snap() {
    tone(230, 0.1, { type: 'triangle', slide: 90, gain: 0.12 });
    noise(0.07, { frequency: 2100, slide: 700, gain: 0.07, q: 0.7 });
  }

  function chomp(multiplier = 1) {
    const base = 150 + multiplier * 8;
    tone(base, 0.09, { type: 'square', slide: base * 0.62, gain: 0.1 });
    tone(base * 1.5, 0.06, { type: 'triangle', slide: base * 0.9, gain: 0.06 });
    noise(0.05, { frequency: 800, gain: 0.05, q: 1.2 });
  }

  function crack() {
    noise(0.16, { frequency: 1500, slide: 300, gain: 0.14, q: 1.6 });
    tone(110, 0.14, { type: 'sawtooth', slide: 60, gain: 0.07 });
  }

  function miss() {
    tone(190, 0.14, { type: 'sine', slide: 108, gain: 0.05 });
    noise(0.12, { frequency: 420, slide: 220, gain: 0.035, q: 0.4 });
  }

  function sting() {
    tone(330, 0.32, { type: 'sawtooth', slide: 62, gain: 0.16 });
    tone(247, 0.28, { type: 'square', slide: 54, gain: 0.07 });
    noise(0.24, { frequency: 1100, slide: 180, gain: 0.09, q: 0.6 });
  }

  function pollinate() {
    const notes = [659.25, 880, 1108.73];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => tone(frequency, 0.28, { type: 'sine', gain: 0.12 }), index * 65);
      window.setTimeout(() => tone(frequency * 2, 0.16, { type: 'triangle', gain: 0.03 }), index * 65);
    });
  }

  function waveUp() {
    tone(329.63, 0.18, { type: 'triangle', gain: 0.11 });
    window.setTimeout(() => tone(493.88, 0.26, { type: 'triangle', gain: 0.1 }), 90);
    window.setTimeout(() => tone(659.25, 0.3, { type: 'sine', gain: 0.07 }), 180);
  }

  function nightBloom() {
    tone(130.81, 1.2, { type: 'sine', gain: 0.1 });
    tone(196, 1.1, { type: 'triangle', gain: 0.05 });
    window.setTimeout(() => tone(261.63, 1.2, { type: 'sine', gain: 0.06 }), 120);
    window.setTimeout(() => tone(392, 0.9, { type: 'sine', gain: 0.035 }), 240);
  }

  function gameOver() {
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => tone(frequency, 0.42, { type: 'triangle', gain: 0.09 }), index * 150);
    });
    window.setTimeout(() => tone(98, 1.4, { type: 'sine', gain: 0.08 }), 560);
  }

  function click() {
    tone(880, 0.05, { type: 'sine', gain: 0.05 });
  }

  function bonus() {
    tone(1046.5, 0.12, { type: 'sine', gain: 0.08 });
    window.setTimeout(() => tone(1318.5, 0.18, { type: 'sine', gain: 0.07 }), 60);
  }

  function toggleMute() {
    muted = !muted;
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.34, context.currentTime, 0.02);
    return muted;
  }

  function unlock() {
    ensure();
  }

  return {
    unlock,
    snap,
    chomp,
    crack,
    miss,
    sting,
    pollinate,
    waveUp,
    nightBloom,
    gameOver,
    click,
    bonus,
    toggleMute,
    isMuted: () => muted,
  };
}
