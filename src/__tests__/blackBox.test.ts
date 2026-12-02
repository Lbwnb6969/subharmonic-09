import { expect, it } from 'vitest';
import { SHIFTS } from '../content/shifts';
import { readFrame, sealFrame } from '../engine/blackBox';
import { createInitialGameState, createGameReducer } from '../engine/gameReducer';

const state = createInitialGameState(SHIFTS, 1);
const reduce = createGameReducer(SHIFTS);
it('round trips pins, relay records and their causal state', () => {
  const pinned = reduce(state, { type: 'TOGGLE_MAP_PIN', sectorId: 'D-2' });
  const tx = reduce(pinned, { type: 'TRANSMIT_RELAY', nowMs: 0 });
  expect(readFrame(sealFrame(tx), 2)).toEqual(tx);
  expect(reduce(tx, { type: 'RETRY_SHIFT' }).history).toEqual([tx.shiftResolution]);
});
it.each([null, 'torn tape', sealFrame(state).replace('unlock-outer-gate', 'torn')])('rejects an unreadable reel', raw => {
  expect(readFrame(raw, 2)).toBeNull();
});
