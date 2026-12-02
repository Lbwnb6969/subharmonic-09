import { angularDeltaDeg, getBandForFrequency } from '../../engine/signalPhysics';
import type { RelaySubmission, ShiftResolution, SignalDefinition, SignalVariant } from '../../engine/types';

export function channel(id: string, callsign: string, frequencyKHz: number, azimuthDeg: number,
  filterCenter: number, sectorId: string, timestampLabel: string, rawTranscript: string,
  traits: Partial<SignalDefinition> = {}): SignalDefinition {
  return { id, callsign, frequencyKHz, azimuthDeg, filterCenter, sectorId, timestampLabel,
    rawTranscript, band: getBandForFrequency(frequencyKHz), encoding: 'CLEAN',
    waveformProfile: 'ORGANIC_VOICE', acousticSignatureNote: '话筒底部有风切声。', ...traits };
}

export function amendment(flag: string, rawTranscript: string): SignalVariant {
  return { requiresFlags: [flag], encoding: 'CLEAN', rawTranscript, rewrittenTag: '复核件' };
}

export function option(id: string, label: string, sublabel: string) {
  return { id, label, sublabel };
}

export function aligned(tx: RelaySubmission, frequency: number, bearing: number) {
  return Math.abs(tx.frequencyKHz - frequency) <= .25 && angularDeltaDeg(tx.azimuthDeg, bearing) <= 12;
}

export function finding(shiftId: string, flag: string, tier: ShiftResolution['tier'], title: string,
  summary: string, futureRewriteHint: string, emfDelta: number): ShiftResolution {
  return { shiftId, tier, title, summary, futureRewriteHint, emfDelta, causalFlagsToAdd: [flag],
    allowsAdvance: shiftId !== 'shift5', flare: { id: shiftId + '_flare', xNorm: .24, yNorm: .59,
      color: tier === 'PERFECT' ? 'green' : tier === 'PARTIAL' ? 'amber' : 'red', label: shiftId === 'shift5' ? '总机回执' : title } };
}
