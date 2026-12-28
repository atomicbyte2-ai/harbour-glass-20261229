// Generated harbour audio: stone rumble on pebbled ice, granite clacks,
// brush hiss while sweeping, and a low bell when an end is scored.
// No audio files; everything is WebAudio noise and oscillators.

export function createAudio() {
  let ctx = null;
  let rumbleGain = null;
  let brushGain = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const makeLoop = (filterType, frequency, q) => {
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = frequency;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      return gain;
    };
    rumbleGain = makeLoop('lowpass', 220, 0.6);
    brushGain = makeLoop('bandpass', 2400, 0.8);
    return ctx;
  }

  function tone(frequency, seconds, gainValue, type = 'sine', when = 0) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + when;
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    setSlide(speed, sweepPower) {
      if (!ctx) return;
      const rumble = Math.min(0.16, speed / 2600);
      rumbleGain.gain.setTargetAtTime(rumble, ctx.currentTime, 0.08);
      brushGain.gain.setTargetAtTime(sweepPower * 0.05, ctx.currentTime, 0.05);
    },
    clack(strength) {
      tone(1180 + strength * 700, 0.09, 0.05 + strength * 0.12, 'triangle');
      tone(310, 0.12, 0.04 + strength * 0.06, 'sine');
    },
    release() {
      tone(196, 0.18, 0.05, 'sine');
    },
    scoreBell(points) {
      for (let i = 0; i < Math.max(1, points); i++) tone(523 + i * 131, 0.7, 0.07, 'sine', i * 0.22);
    },
    harbourBell() {
      tone(262, 1.4, 0.08, 'sine');
      tone(392, 1.1, 0.04, 'sine', 0.05);
    },
  };
}
