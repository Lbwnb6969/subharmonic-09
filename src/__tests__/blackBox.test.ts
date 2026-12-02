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

it('rewinds without importing later witnesses and keeps sealed reports', () => {
  let s = reduce(createInitialGameState(SHIFTS), {type:'TOGGLE_BREAKER',breaker:'mainPower'});
  s = reduce(s,{type:'TRANSMIT_RELAY',nowMs:1});
  s = reduce(s,{type:'ADVANCE_SHIFT'});
  const entered = s;
  s = reduce(s,{type:'TOGGLE_MAP_PIN',sectorId:'D-2'});
  s = reduce(s,{type:'TRANSMIT_RELAY',nowMs:2});
  const back = reduce(s,{type:'REWIND',index:1});
  expect(back.causalFlags).toEqual(entered.causalFlags);
  expect(back.pinnedSectors).toEqual([]);
  expect(back.history).toHaveLength(2);
  expect(reduce(back,{type:'REWIND',index:4})).toBe(back);
  expect(reduce(back,{type:'RESET_GAME'})).toEqual(createInitialGameState(SHIFTS));
});
