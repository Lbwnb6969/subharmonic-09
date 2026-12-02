import { expect, it } from 'vitest';
import { SHIFTS } from '../content/shifts';
import { createGameReducer, createInitialGameState } from '../engine/gameReducer';
import { evaluateAllSignals, resolveActiveSignalContent } from '../engine/signalPhysics';

const reduce = createGameReducer(SHIFTS);
const initial = createInitialGameState(SHIFTS,3);
const shift = SHIFTS[3];
it.each([[252,'ORGANIC_VOICE'],[305,'MIMIC_DEAD_SINE']])('separates same-channel callers at %s', (bearing,profile) => {
  const hit = evaluateAllSignals(shift.signals,{frequencyKHz:98.2,azimuthDeg:Number(bearing),filterValue:.5},initial.breakers,[]).strongest!;
  expect(hit.isLocked).toBe(true);
  expect(hit.signal.waveformProfile).toBe(profile);
});
it.each([
  ['REVERSE',252,'return','closed'],['NORMAL_1X',252,'return','double'],
  ['REVERSE',305,'return','double'],['NORMAL_1X',305,'cut','cut'],
] as const)('files %s at %s via %s', (mode,bearing,directiveId,ending) => {
  let s = reduce(initial,{type:'SET_FREQUENCY',value:90.2});
  s = reduce(s,{type:'SET_AZIMUTH',value:252});
  s = reduce(s,{type:'RECORD_CURRENT_SIGNAL'});
  s = reduce(s,{type:'SET_TAPE_MODE',mode});
  s = reduce(s,{type:'SET_FREQUENCY',value:98.2});
  s = reduce(s,{type:'SET_AZIMUTH',value:bearing});
  s = reduce(s,{type:'SET_RELAY_DIRECTIVE',directiveId});
  s = reduce(s,{type:'TRANSMIT_RELAY',nowMs:1});
  expect(s.causalFlags).toContain('shift4_'+ending);
  expect(resolveActiveSignalContent(shift.signals[3],s.causalFlags).isRewritten).toBe(true);
});
