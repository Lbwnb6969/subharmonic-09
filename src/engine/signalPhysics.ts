import type {
  BreakerState,
  ResolvedSignal,
  SignalDefinition,
  SignalReception,
  TemporalBand,
  TunerState,
} from './types';

export const FREQ_MIN = 88.0;
export const FREQ_MAX = 108.0;

export function getBandForFrequency(freqKHz: number): TemporalBand {
  if (freqKHz < 94.0) return 'PAST';
  if (freqKHz < 102.0) return 'PRESENT';
  return 'PRE_ECHO';
}

export function getBandLabel(band: TemporalBand): { zh: string; en: string; range: string } {
  switch (band) {
    case 'PAST':
      return { zh: '过往回波', en: 'PAST ECHO', range: '88.0–94.0 kHz' };
    case 'PRESENT':
      return { zh: '现世实频', en: 'PRESENT LIVE', range: '94.0–102.0 kHz' };
    case 'PRE_ECHO':
      return { zh: '先兆预波', en: 'PRE-ECHO', range: '102.0–108.0 kHz' };
  }
}

export function normalizeAzimuth(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function angularDeltaDeg(a: number, b: number): number {
  const diff = Math.abs(normalizeAzimuth(a) - normalizeAzimuth(b));
  return diff > 180 ? 360 - diff : diff;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function resolveActiveSignalContent(
  signal: SignalDefinition,
  causalFlags: string[],
): ResolvedSignal {
  let resolved: ResolvedSignal = {
    ...signal,
    isRewritten: false,
  };

  if (signal.variants) {
    for (const variant of signal.variants) {
      const matched = variant.requiresFlags.every((flag) => causalFlags.includes(flag));
      if (matched) {
        resolved = {
          ...resolved,
          timestampLabel: variant.timestampLabel ?? resolved.timestampLabel,
          encoding: variant.encoding ?? resolved.encoding,
          rawTranscript: variant.rawTranscript,
          acousticSignatureNote: variant.acousticSignatureNote ?? resolved.acousticSignatureNote,
          isRewritten: true,
          rewrittenTag: variant.rewrittenTag ?? '因果已改写',
        };
      }
    }
  }

  return resolved;
}

export function evaluateSignalReception(
  signal: ResolvedSignal,
  tuner: TunerState,
  breakers: BreakerState,
): SignalReception {
  if (!breakers.mainPower) {
    return {
      signal,
      freqScore: 0,
      azimuthScore: 0,
      filterScore: 0,
      gainCapped: false,
      clarity: 0,
      strengthDb: -60,
      isLocked: false,
      heterodyneOffsetKHz: 99,
    };
  }

  const freqOffset = tuner.frequencyKHz - signal.frequencyKHz;
  const absFreq = Math.abs(freqOffset);
  // Crisp frequency selectivity: strong within ±0.35 kHz, audible carrier within ±1.6 kHz
  const freqScore = Math.exp(-(absFreq * absFreq) / (2 * 0.34 * 0.34));

  const azDelta = angularDeltaDeg(tuner.azimuthDeg, signal.azimuthDeg);
  // Dish beam lobe: directional peak within ±16 deg, side lobe detectable within ±52 deg
  const azimuthScore = Math.exp(-(azDelta * azDelta) / (2 * 26 * 26));

  const filterDelta = Math.abs(tuner.filterValue - signal.filterCenter);
  // Bandpass filter narrows interference when aligned within ±0.16
  const filterScore = Math.exp(-(filterDelta * filterDelta) / (2 * 0.24 * 0.24));

  // Combined signal quality: frequency is gating, azimuth & filter sharpen clarity
  let clarity = freqScore * (0.28 + 0.48 * azimuthScore + 0.24 * filterScore);

  const gainCapped = Boolean(signal.requiresHighGain && !breakers.highGainAmp);
  if (gainCapped) {
    // Faint whisper detectable so player realizes something is there and needs High-Gain Amp
    clarity = Math.min(clarity * 0.45, 0.34);
  }

  const dual = signal.encoding === 'DUAL_HARMONIC';
  const separated = Math.round(filterDelta * 100) <= 1;
  if (dual && !separated) clarity = Math.min(clarity, 0.58);
  clarity = clamp(clarity, 0, 1);
  const strengthDb = -60 + clarity * 64;
  const isLocked = !gainCapped && clarity >= 0.78 && absFreq <= 0.35 && azDelta <= 18;

  return {
    signal: dual && isLocked ? { ...signal, encoding: 'CLEAN', waveformProfile: 'PHASE_REFERENCE' } : signal,
    freqScore,
    azimuthScore,
    filterScore,
    gainCapped,
    clarity,
    strengthDb,
    isLocked,
    heterodyneOffsetKHz: freqOffset,
  };
}

export interface ReceptionSummary {
  strongest: SignalReception | null;
  all: SignalReception[];
  /** Nearest carrier in frequency (even if dish is pointing away) for heterodyne sweep audio */
  nearestCarrierOffsetKHz: number;
  nearestCarrierStrength: number;
}

export function evaluateAllSignals(
  signals: SignalDefinition[],
  tuner: TunerState,
  breakers: BreakerState,
  causalFlags: string[],
): ReceptionSummary {
  if (!breakers.mainPower) {
    return {
      strongest: null,
      all: [],
      nearestCarrierOffsetKHz: 99,
      nearestCarrierStrength: 0,
    };
  }

  const all = signals.map((sig) =>
    evaluateSignalReception(resolveActiveSignalContent(sig, causalFlags), tuner, breakers),
  );

  let strongest: SignalReception | null = null;
  let nearestCarrierOffsetKHz = 99;
  let nearestCarrierStrength = 0;

  for (const rec of all) {
    if (!strongest || rec.clarity > strongest.clarity) {
      strongest = rec;
    }
    const absOff = Math.abs(rec.heterodyneOffsetKHz);
    if (absOff < Math.abs(nearestCarrierOffsetKHz)) {
      nearestCarrierOffsetKHz = rec.heterodyneOffsetKHz;
      nearestCarrierStrength = clamp(1 - absOff / 1.8, 0, 1) * (rec.gainCapped ? 0.5 : 1);
    }
  }

  return {
    strongest: strongest && strongest.clarity > 0.08 ? strongest : null,
    all,
    nearestCarrierOffsetKHz,
    nearestCarrierStrength,
  };
}

const STATIC_GLYPHS = ['░', '▒', '▓', '█', '·', '—', '≈'];

/**
 * Progressively reveals a transcript as clarity rises from 0.2 -> 0.85.
 * Deterministic per character index + seed so text doesn't strobe unreadably.
 */
export function maskTranscriptByClarity(text: string, clarity: number, seed = 17): string {
  if (clarity >= 0.84) return text;
  if (clarity <= 0.14) {
    return '░░▒▓—— [纯白噪声 · 无有效载波] ——▓▒░░';
  }

  const revealProb = clamp((clarity - 0.16) / 0.68, 0, 1);
  let out = '';

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n' || ch === ' ') {
      out += ch;
      continue;
    }
    // Deterministic hash in [0, 1)
    const hash = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    if (hash <= revealProb) {
      out += ch;
    } else {
      const glyphIdx = Math.floor(hash * 100) % STATIC_GLYPHS.length;
      out += STATIC_GLYPHS[glyphIdx];
    }
  }

  return out;
}
