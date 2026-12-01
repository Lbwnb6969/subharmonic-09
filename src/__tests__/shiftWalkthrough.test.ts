import { describe, expect, it } from 'vitest';
import { SHIFTS } from '../content/shifts';
import { createGameReducer, createInitialGameState } from '../engine/gameReducer';
import { evaluateAllSignals } from '../engine/signalPhysics';
import { MAX_POWER_WATTS } from '../engine/stationSimulation';

describe('full vertical slice playthrough (Shift 1 & Shift 2)', () => {
  const reducer = createGameReducer(SHIFTS);

  it('completes Shift 1 with perfect causal rewrite and verifies live Future signal change', () => {
    let state = createInitialGameState(SHIFTS, 0);
    expect(state.breakers.mainPower).toBe(false);

    // 1. Flip main breaker ON
    state = reducer(state, { type: 'TOGGLE_BREAKER', breaker: 'mainPower' });
    expect(state.breakers.mainPower).toBe(true);
    expect(state.powerWatts).toBe(75);

    // 2. Tune to Future Pre-Echo (105.4 kHz / 42 deg / 0.62) and record tape
    state = reducer(state, { type: 'SET_FREQUENCY', value: 105.4 });
    state = reducer(state, { type: 'SET_AZIMUTH', value: 42 });
    state = reducer(state, { type: 'SET_FILTER', value: 0.62 });
    state = reducer(state, { type: 'RECORD_CURRENT_SIGNAL' });
    expect(state.tapes).toHaveLength(1);
    expect(state.tapes[0].decoded).toBe(false);

    // Play at 0.5x to decode
    state = reducer(state, { type: 'SET_TAPE_MODE', mode: 'HALF_05X' });
    expect(state.tapes[0].decoded).toBe(true);

    // 3. Tune to Past Echo (90.6 kHz / 216 deg / 0.38), record & REV decode
    state = reducer(state, { type: 'SET_FREQUENCY', value: 90.6 });
    state = reducer(state, { type: 'SET_AZIMUTH', value: 216 });
    state = reducer(state, { type: 'SET_FILTER', value: 0.38 });
    state = reducer(state, { type: 'RECORD_CURRENT_SIGNAL' });
    state = reducer(state, { type: 'SET_TAPE_MODE', mode: 'REVERSE' });
    expect(state.tapes[1].decoded).toBe(true);

    // 4. Tune to Present Borealis-2 (96.8 kHz / 118 deg) & transmit C-2 + AMBER-7
    state = reducer(state, { type: 'SET_FREQUENCY', value: 96.8 });
    state = reducer(state, { type: 'SET_AZIMUTH', value: 118 });
    state = reducer(state, { type: 'SET_FILTER', value: 0.52 });
    state = reducer(state, { type: 'SET_RELAY_DIRECTIVE', directiveId: 'route-c2' });
    state = reducer(state, { type: 'SET_RELAY_CIPHER', cipherId: 'cipher-amber7' });
    state = reducer(state, { type: 'TRANSMIT_RELAY', nowMs: 1000 });

    expect(state.shiftResolution?.tier).toBe('PERFECT');
    expect(state.causalFlags).toContain('shift1_saved_perfect');
    expect(state.activeFlares[0]?.color).toBe('green');

    // 5. Re-tune back to Future Pre-Echo 105.4 kHz and verify future is REWRITTEN!
    const rewritten = evaluateAllSignals(
      SHIFTS[0].signals,
      { frequencyKHz: 105.4, azimuthDeg: 42, filterValue: 0.62 },
      state.breakers,
      state.causalFlags,
    );
    expect(rewritten.strongest?.signal.isRewritten).toBe(true);
    expect(rewritten.strongest?.signal.rawTranscript).toContain('安全抵达谷底避难所');
  });

  it('enforces 100W power overload protection and resolves Shift 2 Mimic breach & true rescue', () => {
    let state = createInitialGameState(SHIFTS, 1);

    // Attempting High-Gain while Lamp + Heater are both ON must overload (>100W)
    state = reducer(state, { type: 'TOGGLE_BREAKER', breaker: 'highGainAmp' });
    expect(state.breakers.highGainAmp).toBe(false);
    expect(state.powerTrippedWarning).toContain(`${MAX_POWER_WATTS}W`);

    // Turn off Cabin Heater, then engage High-Gain Amp cleanly (30 + 20 + 45 = 95W)
    state = reducer(state, { type: 'TOGGLE_BREAKER', breaker: 'cabinHeater' });
    state = reducer(state, { type: 'TOGGLE_BREAKER', breaker: 'highGainAmp' });
    expect(state.breakers.highGainAmp).toBe(true);
    expect(state.powerWatts).toBe(95);

    // Verify cabin cools and frost grows when heater is off
    const beforeTemp = state.cabinTempC;
    for (let i = 0; i < 30; i++) {
      state = reducer(state, { type: 'TICK_SIMULATION', dtSeconds: 1 });
    }
    expect(state.cabinTempC).toBeLessThan(beforeTemp);
    expect(state.frostLevel).toBeGreaterThan(0.2);

    // Test bad decision: unlocking Outer Gate triggers Mimic Breach
    state = reducer(state, { type: 'SET_RELAY_DIRECTIVE', directiveId: 'unlock-outer-gate' });
    state = reducer(state, { type: 'TRANSMIT_RELAY', nowMs: 2000 });
    expect(state.shiftResolution?.tier).toBe('BREACH');
    expect(state.breachActive).toBe(true);

    // Rewind Shift 2 cleanly and execute true rescue on 95.1 kHz / 252 deg with snowline cipher
    state = reducer(state, { type: 'RETRY_SHIFT' });
    expect(state.breachActive).toBe(false);
    state = reducer(state, { type: 'SET_FREQUENCY', value: 95.1 });
    state = reducer(state, { type: 'SET_AZIMUTH', value: 252 });
    state = reducer(state, { type: 'SET_FILTER', value: 0.68 });
    state = reducer(state, { type: 'SET_RELAY_DIRECTIVE', directiveId: 'ignite-west-shed' });
    state = reducer(state, { type: 'SET_RELAY_CIPHER', cipherId: 'cipher-snowline' });
    state = reducer(state, { type: 'TRANSMIT_RELAY', nowMs: 3000 });

    expect(state.shiftResolution?.tier).toBe('PERFECT');
    expect(state.causalFlags).toContain('shift2_saved_real');
  });
});
