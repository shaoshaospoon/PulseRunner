/**
 * Generates procedural drum loops using pure Web Audio API.
 * No external files required.
 */

// Helper to create a noise buffer (for snares/hats)
const createNoiseBuffer = (ctx: AudioContext): AudioBuffer => {
  const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
};

// Procedural kick drum
const scheduleKick = (ctx: AudioContext, destination: AudioNode, time: number) => {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.connect(gain);
  gain.connect(destination);

  osc.frequency.setValueAtTime(150, time);
  osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
  
  gain.gain.setValueAtTime(0.8, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);

  osc.start(time);
  osc.stop(time + 0.5);
};

// Procedural Snare
const scheduleSnare = (ctx: AudioContext, destination: AudioNode, noiseBuffer: AudioBuffer, time: number) => {
  // Tone
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.connect(oscGain);
  oscGain.connect(destination);
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(250, time);
  oscGain.gain.setValueAtTime(0.2, time);
  oscGain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
  osc.start(time);
  osc.stop(time + 0.2);

  // Noise (The snap)
  const noiseSrc = ctx.createBufferSource();
  const noiseFilter = ctx.createBiquadFilter();
  const noiseGain = ctx.createGain();

  noiseSrc.buffer = noiseBuffer;
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.value = 1000;
  
  noiseSrc.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(destination);

  noiseGain.gain.setValueAtTime(0.4, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.2);
  
  noiseSrc.start(time);
  noiseSrc.stop(time + 0.2);
};

// Procedural HiHat
const scheduleHiHat = (ctx: AudioContext, destination: AudioNode, noiseBuffer: AudioBuffer, time: number, open: boolean = false) => {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  src.buffer = noiseBuffer;
  filter.type = 'highpass';
  filter.frequency.value = 5000;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(destination);

  const duration = open ? 0.3 : 0.05;
  const volume = open ? 0.3 : 0.15;

  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + duration);

  src.start(time);
  src.stop(time + duration);
};

export const createLoop = async (ctx: AudioContext, bpm: number, type: 'SLOW' | 'MEDIUM' | 'FAST'): Promise<AudioBuffer> => {
  const durationSeconds = (60 / bpm) * 4; // 1 bar (4 beats)
  // Create an offline context to render the loop into a buffer
  const offlineCtx = new OfflineAudioContext(2, ctx.sampleRate * durationSeconds, ctx.sampleRate);
  
  const noiseBuffer = createNoiseBuffer(ctx);
  const beatTime = 60 / bpm;

  // Master comp for the loop
  const compressor = offlineCtx.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.ratio.value = 12;
  compressor.connect(offlineCtx.destination);

  // Schedule beats based on type
  if (type === 'SLOW') {
    // 80 BPM - Hip Hop / Downtempo
    // Kick on 1, 2.5, 3.5
    scheduleKick(offlineCtx as unknown as AudioContext, compressor, 0);
    scheduleKick(offlineCtx as unknown as AudioContext, compressor, beatTime * 1.5);
    scheduleKick(offlineCtx as unknown as AudioContext, compressor, beatTime * 2.5); // subtle kick

    // Snare on 2, 4
    scheduleSnare(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, beatTime);
    scheduleSnare(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, beatTime * 3);

    // Hats: 8th notes
    for (let i = 0; i < 8; i++) {
      scheduleHiHat(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, i * (beatTime / 2), i % 4 === 2);
    }
  } else if (type === 'MEDIUM') {
    // 120 BPM - House / Pop
    // Kick on every beat
    for (let i = 0; i < 4; i++) {
      scheduleKick(offlineCtx as unknown as AudioContext, compressor, i * beatTime);
    }
    // Snare on 2, 4
    scheduleSnare(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, beatTime);
    scheduleSnare(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, beatTime * 3);
    
    // Off-beat open hats
    for (let i = 0; i < 4; i++) {
        scheduleHiHat(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, i * beatTime + (beatTime / 2), true);
    }
  } else {
    // 160 BPM - Drum & Bass style
    // Kick complex pattern
    scheduleKick(offlineCtx as unknown as AudioContext, compressor, 0);
    scheduleKick(offlineCtx as unknown as AudioContext, compressor, beatTime * 2.5);
    
    // Snare on 2, 4
    scheduleSnare(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, beatTime);
    scheduleSnare(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, beatTime * 3);

    // Fast hats (16th notes)
    for (let i = 0; i < 16; i++) {
      scheduleHiHat(offlineCtx as unknown as AudioContext, compressor, noiseBuffer, i * (beatTime / 4));
    }
  }

  return await offlineCtx.startRendering();
};