// Web Audio synthesizer & mixer for cricket broadcast SFX, crowd bed, mic & video audio routing

class CricketAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private destNode: MediaStreamAudioDestinationNode | null = null;

  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdEnabled = false;
  private crowdVolume = 0.25;

  private micGain: GainNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;

  private videoSources = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();
  private clipGain: GainNode | null = null;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.destNode = this.ctx.createMediaStreamDestination();

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.destNode);

      this.clipGain = this.ctx.createGain();
      this.clipGain.gain.value = 0.85;
      this.clipGain.connect(this.masterGain);

      this.crowdGain = this.ctx.createGain();
      this.crowdGain.gain.value = 0;
      this.crowdGain.connect(this.masterGain);

      this.micGain = this.ctx.createGain();
      this.micGain.gain.value = 1.0;
      this.micGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getExportAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.destNode?.stream ?? null;
  }

  public attachVideoElement(video: HTMLVideoElement) {
    try {
      const ctx = this.ensureContext();
      if (!this.videoSources.has(video) && this.clipGain) {
        const src = ctx.createMediaElementSource(video);
        src.connect(this.clipGain);
        this.videoSources.set(video, src);
      }
    } catch {
      // Ignore if already attached or cross-origin restricted
    }
  }

  public setClipVolume(vol: number) {
    this.ensureContext();
    if (this.clipGain && this.ctx) {
      this.clipGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime, 0.04);
    }
  }

  public setMicVolume(vol: number) {
    this.ensureContext();
    if (this.micGain && this.ctx) {
      this.micGain.gain.setTargetAtTime(Math.max(0, Math.min(1.5, vol)), this.ctx.currentTime, 0.04);
    }
  }

  public async setMicEnabled(enabled: boolean): Promise<boolean> {
    const ctx = this.ensureContext();
    if (enabled) {
      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.micSource = ctx.createMediaStreamSource(this.micStream);
        if (this.micGain) {
          this.micSource.connect(this.micGain);
        }
        return true;
      } catch {
        return false;
      }
    } else {
      if (this.micSource) {
        this.micSource.disconnect();
        this.micSource = null;
      }
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      return false;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }
    return buffer;
  }

  public setCrowdBed(enabled: boolean, volume: number) {
    const ctx = this.ensureContext();
    this.crowdEnabled = enabled;
    this.crowdVolume = volume;

    if (enabled) {
      if (!this.crowdSource) {
        const buffer = this.createNoiseBuffer(ctx, 4.0);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 620;
        filter.Q.value = 0.65;

        src.connect(filter);
        if (this.crowdGain) {
          filter.connect(this.crowdGain);
        }
        src.start();
        this.crowdSource = src;
      }
      if (this.crowdGain) {
        this.crowdGain.gain.setTargetAtTime(volume * 0.65, ctx.currentTime, 0.2);
      }
    } else if (this.crowdGain) {
      this.crowdGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    }
  }

  public updateCrowdBedVolume(volume: number) {
    this.crowdVolume = volume;
    if (this.crowdEnabled && this.crowdGain && this.ctx) {
      this.crowdGain.gain.setTargetAtTime(volume * 0.65, this.ctx.currentTime, 0.08);
    }
  }

  public playCrowdRoar(type: 'boundary' | 'wicket') {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const dur = type === 'boundary' ? 2.6 : 2.9;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(type === 'boundary' ? 950 : 720, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(type === 'boundary' ? 1450 : 520, ctx.currentTime + 1.1);
    filter.Q.value = 0.7;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.45, ctx.currentTime + 0.35);
    env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    noise.start();
    noise.stop(ctx.currentTime + dur);
  }

  public playBatCrack() {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.065);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.55, ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.075);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  public playReplayWhoosh() {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const dur = 0.55;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2600, ctx.currentTime + 0.25);
    filter.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + dur);
    filter.Q.value = 2.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, ctx.currentTime);
    env.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.22);
    env.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    noise.start();
    noise.stop(ctx.currentTime + dur);
  }
}

export const audioEngine = new CricketAudioEngine();
