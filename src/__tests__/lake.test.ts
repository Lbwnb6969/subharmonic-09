import { expect, it } from 'vitest';
import { SHIFTS } from '../content/shifts';
import { createInitialGameState, createGameReducer } from '../engine/gameReducer';
import { evaluateAllSignals, resolveActiveSignalContent } from '../engine/signalPhysics';

const reduce = createGameReducer(SHIFTS);
const lake = SHIFTS[2];
const initial = createInitialGameState(SHIFTS, 2);
it.each([[.62,false],[.63,true],[.65,true],[.66,false]] as const)('separates at filter %s', (filterValue, ok) => {
  const hit = evaluateAllSignals(lake.signals,{frequencyKHz:99.6,azimuthDeg:216,filterValue},initial.breakers,[]).strongest!;
  expect(hit.isLocked).toBe(ok);
  expect(hit.signal.encoding).toBe(ok ? 'CLEAN' : 'DUAL_HARMONIC');
});
it.each([['phase','stable'],['drive','storm'],['publish','cordon']])('files %s and changes the morning report', (directiveId, flag) => {
  let s = reduce(initial,{type:'SET_FREQUENCY',value:99.6});
  s = reduce(s,{type:'SET_AZIMUTH',value:216});
  s = reduce(s,{type:'SET_FILTER',value:.64});
  s = reduce(s,{type:'RECORD_CURRENT_SIGNAL'});
  s = reduce(s,{type:'SET_RELAY_DIRECTIVE',directiveId});
  s = reduce(s,{type:'TRANSMIT_RELAY',nowMs:1});
  expect(s.causalFlags).toContain('shift3_'+flag);
  expect(resolveActiveSignalContent(lake.signals[3],s.causalFlags).isRewritten).toBe(true);
});
it('preserves the source of the buoy offset', () => {
  expect(resolveActiveSignalContent(lake.signals[1],['shift2_saved_real']).rawTranscript).toContain('林岚');
  expect(resolveActiveSignalContent(lake.signals[1],[]).rawTranscript).toContain('浮标');
});
