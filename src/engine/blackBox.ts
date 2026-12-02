import type { GameState } from './types';

// The tape leader carries its format revision and a checksum of the payload.
function checksum(payload: string): number {
  let sum = 2166136261;
  for (let i = 0; i < payload.length; i++) sum = Math.imul(sum ^ payload.charCodeAt(i), 16777619);
  return sum >>> 0;
}

export function sealFrame(state: GameState): string {
  const payload = JSON.stringify({ ...state, manualOpen: false, lastTransmitAt: 0 });
  return JSON.stringify({ revision: 1, checksum: checksum(payload), payload });
}

export function readFrame(raw: string | null, shiftCount: number): GameState | null {
  if (!raw) return null;
  try {
    const reel = JSON.parse(raw);
    if (reel.revision !== 1 || typeof reel.payload !== 'string' || checksum(reel.payload) !== reel.checksum) return null;
    const frame: GameState = JSON.parse(reel.payload);
    if (!Number.isInteger(frame.currentShiftIndex) || frame.currentShiftIndex < 0 || frame.currentShiftIndex >= shiftCount) return null;
    return frame;
  } catch {
    return null;
  }
}
