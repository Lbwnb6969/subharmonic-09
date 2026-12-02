import { expect, it } from 'vitest';
import { SHIFTS } from '../content/shifts';
import { createGameReducer, createInitialGameState } from '../engine/gameReducer';
import { resolveActiveSignalContent } from '../engine/signalPhysics';

const flags = ['shift1_saved_perfect','shift2_saved_real','shift3_stable','shift4_closed'];
const reduce = createGameReducer(SHIFTS);
function file(directiveId: string, causalFlags = flags, driftEmf = 69.99) {
  return reduce({...createInitialGameState(SHIFTS,4), causalFlags, driftEmf,
    selectedDirectiveId:directiveId, tuner:{frequencyKHz:100.2,azimuthDeg:355,filterValue:.5}},
    {type:'TRANSMIT_RELAY',nowMs:1});
}
it.each([['earth','dawn'],['seal','redacted'],['link','choir']])('seals the %s dossier', (action,id) => {
  const s = file(action);
  expect(s.causalFlags).toContain('shift5_'+id);
  expect(s.history[0].summary).toContain('林岚亲签');
  expect(resolveActiveSignalContent(SHIFTS[4].signals[2],s.causalFlags).isRewritten).toBe(true);
});
it.each(flags)('requires witness %s for quiet dawn', flag => {
  expect(file('earth',flags.filter(f => f !== flag)).causalFlags).toContain('shift5_tenth');
});
it('returns the tenth voice at the field threshold', () => {
  const s = file('earth',flags,70);
  expect(s.causalFlags).toContain('shift5_tenth');
  expect(resolveActiveSignalContent(SHIFTS[4].signals[2],s.causalFlags).rawTranscript).toContain('空螺孔');
});
it('honours the earlier military seizure', () => {
  expect(file('link',['shift3_cordon']).causalFlags).toContain('shift5_redacted');
});
