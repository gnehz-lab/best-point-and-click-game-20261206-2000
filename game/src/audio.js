// WebAudio sound: howling wind, thunder, footsteps, pickups and the lamp bell. Nothing starts until the
// first user gesture (browsers require it); every sound is synthesised, there are no audio files.
import { makeRng } from './prng.js';

export function createAudio() {
  let ac = null;
  let master = null;
  let noise = null;
  let muted = false;

  function noiseBuffer(seconds) {
    const rng = makeRng(1234);
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = last * 0.96 + (rng() * 2 - 1) * 0.2; // brown-ish noise
      d[i] = last;
    }
    return buf;
  }

  function start() {
    if (ac || typeof AudioContext === 'undefined') return;
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.7;
    master.connect(ac.destination);
    noise = noiseBuffer(3);
    // wind: looping noise through a moving band-pass filter
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.7;
    const gain = ac.createGain();
    gain.gain.value = 0.55;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.17;
    const lfoDepth = ac.createGain();
    lfoDepth.gain.value = 260;
    lfo.connect(lfoDepth).connect(band.frequency);
    const lfo2 = ac.createOscillator();
    lfo2.frequency.value = 0.31;
    const d2 = ac.createGain();
    d2.gain.value = 0.25;
    lfo2.connect(d2).connect(gain.gain);
    src.connect(band).connect(gain).connect(master);
    [src, lfo, lfo2].forEach((n) => n.start());
  }

  function burst(freq, dur, vol, type = 'lowpass') {
    if (!ac) return;
    const src = ac.createBufferSource();
    src.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(f).connect(g).connect(master);
    src.start(ac.currentTime, 0.4, dur + 0.1);
  }

  function tone(freq, at, dur, vol, type = 'sine') {
    if (!ac) return;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ac.createGain();
    const t0 = ac.currentTime + at;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  return {
    start,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.7;
      return muted;
    },
    thunder: () => burst(180, 2.4, 1.4),
    step: () => burst(700, 0.07, 0.35),
    pickup() {
      tone(660, 0, 0.18, 0.25);
      tone(990, 0.1, 0.25, 0.22);
    },
    deny: () => tone(180, 0, 0.22, 0.2, 'triangle'),
    select: () => tone(520, 0, 0.08, 0.18),
    lampLit() {
      burst(1400, 1.2, 0.5, 'bandpass');
      [440, 660, 880, 1320].forEach((f, i) => tone(f, 0.4 + i * 0.18, 2.4, 0.18));
    },
  };
}
