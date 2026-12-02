import type { SignalReception, TapePlaybackMode, TemporalBand } from '../engine/types';

export interface AudioSnapshot {
  powered: boolean;
  muted: boolean;
  clarity: number;
  nearestCarrierOffsetKHz: number;
  nearestCarrierStrength: number;
  band: TemporalBand;
  strongest: SignalReception | null;
  frostLevel: number;
  driftEmf: number;
  tapeMode: TapePlaybackMode;
  breachActive: boolean;
}

class RadioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private staticGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private carrierOsc: OscillatorNode | null = null;
  private carrierGain: GainNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private subGain: GainNode | null = null;
  private lastKnobTickMs = 0;
  private initialized = false;

  public ensureStarted(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      this.masterGain = master;

      // 1. White noise buffer for shortwave static & alpine wind
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.12) * 0.65;
      }

      // Shortwave static chain
      const staticSource = ctx.createBufferSource();
      staticSource.buffer = noiseBuffer;
      staticSource.loop = true;
      const staticFilter = ctx.createBiquadFilter();
      staticFilter.type = 'bandpass';
      staticFilter.frequency.value = 1350;
      staticFilter.Q.value = 1.1;
      const staticGain = ctx.createGain();
      staticGain.gain.value = 0.0001;
      staticSource.connect(staticFilter);
      staticFilter.connect(staticGain);
      staticGain.connect(master);
      staticSource.start();
      this.staticGain = staticGain;

      // Alpine wind behind glass
      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 260;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.09;
      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSource.start();
      this.windGain = windGain;

      // 60Hz vacuum tube warm hum
      const humOsc = ctx.createOscillator();
      humOsc.type = 'triangle';
      humOsc.frequency.value = 60;
      const humGain = ctx.createGain();
      humGain.gain.value = 0.0001;
      humOsc.connect(humGain);
      humGain.connect(master);
      humOsc.start();
      this.humGain = humGain;

      // Heterodyne carrier whistle + Mimic 142Hz dead sine
      const carrierOsc = ctx.createOscillator();
      carrierOsc.type = 'sine';
      carrierOsc.frequency.value = 520;
      const carrierGain = ctx.createGain();
      carrierGain.gain.value = 0.0001;
      carrierOsc.connect(carrierGain);
      carrierGain.connect(master);
      carrierOsc.start();
      this.carrierOsc = carrierOsc;
      this.carrierGain = carrierGain;

      // Sub-harmonic Pre-Echo / Past drone
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = 110;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.0001;
      subOsc.connect(subGain);
      subGain.connect(master);
      subOsc.start();
      this.subOsc = subOsc;
      this.subGain = subGain;

      this.initialized = true;
    } catch {
      // Ignore Web Audio errors in headless environments
    }
  }

  public update(snapshot: AudioSnapshot): void {
    if (!this.initialized || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const targetMaster = snapshot.muted ? 0.0001 : 0.42;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.06);

    if (this.windGain) {
      const windVol = 0.07 + snapshot.frostLevel * 0.06;
      this.windGain.gain.setTargetAtTime(windVol, now, 0.15);
    }

    if (!snapshot.powered) {
      this.staticGain?.gain.setTargetAtTime(0.0001, now, 0.08);
      this.humGain?.gain.setTargetAtTime(0.0001, now, 0.08);
      this.carrierGain?.gain.setTargetAtTime(0.0001, now, 0.05);
      this.subGain?.gain.setTargetAtTime(0.0001, now, 0.08);
      return;
    }

    this.humGain?.gain.setTargetAtTime(0.025 + (snapshot.driftEmf / 100) * 0.02, now, 0.15);

    const isMimic =
      snapshot.strongest?.signal.waveformProfile === 'MIMIC_DEAD_SINE' &&
      snapshot.clarity > 0.45;

    // Static ducks as signal clarity locks (and drops eerily to zero on Mimic!)
    const staticVol = isMimic
      ? Math.max(0.002, (1 - snapshot.clarity) * 0.14)
      : Math.max(0.018, (1 - snapshot.clarity * 0.78) * 0.15);
    const crackle = snapshot.driftEmf > 70 && Math.sin(now * 7.31) > 0.975 ? 0.085 : 0;
    this.staticGain?.gain.setTargetAtTime(staticVol + crackle, now, 0.06);

    // Carrier tone: either heterodyne tuning whistle or locked 142Hz dead sine / beacon
    if (this.carrierOsc && this.carrierGain) {
      if (snapshot.breachActive || isMimic) {
        this.carrierOsc.frequency.setTargetAtTime(142, now, 0.04);
        this.carrierGain.gain.setTargetAtTime(
          snapshot.breachActive ? 0.14 : 0.03 + snapshot.clarity * 0.08,
          now,
          0.05,
        );
      } else if (snapshot.strongest?.signal.encoding === 'DUAL_HARMONIC' ||
                 snapshot.strongest?.signal.waveformProfile === 'PHASE_REFERENCE') {
        this.carrierOsc.frequency.setTargetAtTime(260, now, .025);
        const beating = snapshot.strongest.signal.encoding === 'DUAL_HARMONIC' ? 1 + .75 * Math.cos(now * 14) : 1;
        this.carrierGain.gain.setTargetAtTime(.055 * beating * snapshot.clarity, now, .025);
      } else if (snapshot.strongest?.isLocked && snapshot.strongest.signal.morseHint) {
        // Each cell lasts one Morse unit; silence separates marks, digits and repeats.
        const pattern = snapshot.strongest.signal.morseHint;
        const mark = pattern[Math.floor(now / .12) % pattern.length] === '1';
        this.carrierOsc.frequency.setTargetAtTime(540, now, .015);
        this.carrierGain.gain.setTargetAtTime(mark ? .085 : .001, now, .012);
      } else if (snapshot.nearestCarrierStrength > 0.08) {
        const absOff = Math.abs(snapshot.nearestCarrierOffsetKHz);
        // Classic shortwave heterodyne pitch: high when slightly off, descends cleanly as you zero in
        const pitch = absOff < 0.12 ? 280 : 260 + absOff * 920;
        const vol =
          absOff < 0.18
            ? 0.015 * snapshot.clarity
            : snapshot.nearestCarrierStrength * 0.042;
        this.carrierOsc.frequency.setTargetAtTime(Math.min(2200, pitch), now, 0.03);
        this.carrierGain.gain.setTargetAtTime(vol, now, 0.04);
      } else {
        this.carrierGain.gain.setTargetAtTime(0.0001, now, 0.05);
      }
    }

    // Band atmospheric sub-harmonic shimmer
    if (this.subOsc && this.subGain) {
      const subFreq =
        snapshot.band === 'PRE_ECHO'
          ? 164.8
          : snapshot.band === 'PAST'
            ? 98.0
            : 123.5;
      const subVol =
        snapshot.band === 'PRESENT'
          ? 0.006
          : 0.018 + snapshot.clarity * 0.028;
      this.subOsc.frequency.setTargetAtTime(
        snapshot.tapeMode === 'HALF_05X' ? 54 + 2 * Math.sin(now * 4) :
        snapshot.tapeMode === 'REVERSE' ? 110 + 34 * (now % 0.7) : subFreq, now, 0.08);
      this.subGain.gain.setTargetAtTime(
        snapshot.tapeMode === 'HALF_05X' || snapshot.tapeMode === 'REVERSE' ? 0.05 : subVol, now, 0.08);
    }
  }

  public playBreakerClick(on: boolean, overloaded = false): void {
    this.ensureStarted();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = overloaded ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(overloaded ? 180 : on ? 160 : 110, now);
    osc.frequency.exponentialRampToValueAtTime(overloaded ? 65 : 42, now + (overloaded ? 0.18 : 0.06));
    gain.gain.setValueAtTime(overloaded ? 0.25 : 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (overloaded ? 0.2 : 0.07));
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (overloaded ? 0.21 : 0.08));
  }

  public playKnobTick(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastKnobTickMs < 38) return;
    this.lastKnobTickMs = nowMs;
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.016);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  public playTapeClunk(mode: TapePlaybackMode | 'REC'): void {
    this.ensureStarted();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = mode === 'REC' ? 240 : mode === 'HALF_05X' ? 130 : mode === 'REVERSE' ? 310 : 190;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playTransmitBurst(): void {
    this.ensureStarted();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Short crisp CW Morse callsign burst: - . . -
    const pattern = [0.14, 0.06, 0.06, 0.16];
    let t = now;
    for (const dur of pattern) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 720;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.01);
      gain.gain.setValueAtTime(0.15, t + dur - 0.01);
      gain.gain.linearRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.01);
      t += dur + 0.055;
    }
  }
}

export const radioAudio = new RadioAudioEngine();
