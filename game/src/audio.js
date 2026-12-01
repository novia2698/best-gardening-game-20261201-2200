// All sound is synthesized with WebAudio: short blips for planting, watering,
// harvesting and coins. No audio files, no network, and nothing to load.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx === null) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        ctx = AC ? new AC() : null;
      } catch {
        ctx = null;
      }
    }
    if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function blip(freq, dur, type, gain) {
    return (muted) => {
      if (muted) return;
      const ac = ensure();
      if (ac === null) return;
      try {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        g.gain.setValueAtTime(gain, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
        osc.connect(g).connect(ac.destination);
        osc.start();
        osc.stop(ac.currentTime + dur);
      } catch {
        // Sound is garnish: a failure here never stops the game.
      }
    };
  }
  const plant = blip(520, 0.12, 'sine', 0.08);
  const water = blip(300, 0.18, 'triangle', 0.06);
  const harvest = blip(760, 0.14, 'sine', 0.09);
  const coins = blip(980, 0.2, 'square', 0.05);
  const day = blip(392, 0.25, 'triangle', 0.07);
  return {
    plant: (m) => plant(m),
    water: (m) => water(m),
    harvest: (m) => harvest(m),
    coins: (m) => coins(m),
    day: (m) => day(m),
  };
}

// A tiny jingle for a ripe harvest: three rising notes, one call.
export function harvestJingle(audio, muted) {
  if (muted || !audio) return;
  try {
    audio.harvest(muted);
    window.setTimeout(() => audio.coins(muted), 120);
  } catch {
    // Sound is garnish.
  }
}
