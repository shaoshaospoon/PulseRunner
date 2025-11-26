import { TempoState } from '../types';

class AudioEngine {
  private ctx: AudioContext | null = null;
  public analyser: AnalyserNode | null = null;
  
  // Storage for the 3 tracks
  private buffers: Record<TempoState, AudioBuffer | null> = {
    [TempoState.SLOW]: null,
    [TempoState.MEDIUM]: null,
    [TempoState.FAST]: null,
  };

  // Currently playing nodes
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  
  private currentTempoState: TempoState = TempoState.SLOW;
  private isPlaying: boolean = false;

  constructor() {
    // Lazy init in methods to ensure user gesture
  }

  private initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.connect(this.ctx.destination); // Master out
    }
  }

  /**
   * Decodes an ArrayBuffer (from file upload) into an AudioBuffer
   */
  async loadTrack(tempo: TempoState, fileBuffer: ArrayBuffer): Promise<AudioBuffer> {
    this.initContext();
    if (!this.ctx) throw new Error("AudioContext failed");

    // Decode audio data
    // Note: decodeAudioData detaches the array buffer, so we operate on a copy if needed, 
    // but here we consume the file read directly.
    const audioBuffer = await this.ctx.decodeAudioData(fileBuffer);
    this.buffers[tempo] = audioBuffer;
    return audioBuffer;
  }

  getTrackStatus() {
    return {
      [TempoState.SLOW]: !!this.buffers[TempoState.SLOW],
      [TempoState.MEDIUM]: !!this.buffers[TempoState.MEDIUM],
      [TempoState.FAST]: !!this.buffers[TempoState.FAST],
    };
  }

  /**
   * Starts playback based on the current tempo state
   */
  start() {
    this.initContext();
    if (!this.ctx) return;
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying) return;
    
    this.isPlaying = true;
    this.playState(this.currentTempoState, 0); // Immediate start
  }

  /**
   * Stops all playback
   */
  stop() {
    if (this.activeSource) {
        try {
            this.activeSource.stop();
        } catch(e) {/* ignore */}
        this.activeSource = null;
    }
    this.isPlaying = false;
  }

  /**
   * Handles pace updates and triggers crossfades if the zone changes
   */
  setPace(pace: number) {
    const newState = this.getPaceState(pace);
    
    if (newState !== this.currentTempoState) {
      this.currentTempoState = newState;
      if (this.isPlaying) {
        this.crossfadeTo(newState);
      }
    }
  }

  private getPaceState(pace: number): TempoState {
    if (pace < 7) return TempoState.SLOW;
    if (pace < 12) return TempoState.MEDIUM;
    return TempoState.FAST;
  }

  /**
   * Crossfades from current track to new track
   */
  private crossfadeTo(newState: TempoState) {
    if (!this.ctx || !this.analyser) return;

    const buffer = this.buffers[newState];
    if (!buffer) {
      console.warn(`No track loaded for ${newState}`);
      // Optionally stop music or keep playing previous if new one missing? 
      // For now, let's just fade out old one.
      if (this.activeGain) {
         this.activeGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1);
      }
      return;
    }

    const FADE_TIME = 2.0; // Seconds

    // 1. Create new source chain
    const newSource = this.ctx.createBufferSource();
    newSource.buffer = buffer;
    newSource.loop = true;
    
    const newGain = this.ctx.createGain();
    newSource.connect(newGain);
    newGain.connect(this.analyser); // Connect to master/analyser

    // 2. Prepare new track volume (Start Silent)
    newGain.gain.setValueAtTime(0, this.ctx.currentTime);
    newGain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + FADE_TIME);

    // 3. Start new track
    newSource.start(0);

    // 4. Fade out old track
    if (this.activeGain && this.activeSource) {
      const oldSource = this.activeSource;
      this.activeGain.gain.setValueAtTime(this.activeGain.gain.value, this.ctx.currentTime);
      this.activeGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + FADE_TIME);
      
      // Stop old source after fade
      setTimeout(() => {
        try {
            oldSource.stop();
            oldSource.disconnect();
        } catch(e) {}
      }, FADE_TIME * 1000 + 100);
    }

    // 5. Update References
    this.activeSource = newSource;
    this.activeGain = newGain;
  }

  /**
   * Internal helper to start a specific state immediately (no crossfade, used on start)
   */
  private playState(state: TempoState, fadeDuration: number = 0.1) {
    if (!this.ctx || !this.analyser) return;

    const buffer = this.buffers[state];
    if (!buffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = this.ctx.createGain();
    source.connect(gain);
    gain.connect(this.analyser);

    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + fadeDuration);

    source.start(0);

    this.activeSource = source;
    this.activeGain = gain;
  }
}

export const audioEngine = new AudioEngine();