import { describe, expect, it } from 'vitest';
import {
  angularDeltaDeg,
  evaluateAllSignals,
  getBandForFrequency,
  maskTranscriptByClarity,
} from '../engine/signalPhysics';
import { SHIFT_1_BOREALIS } from '../content/shifts/shift1_borealis';
import { SHIFT_2_MIDNIGHT } from '../content/shifts/shift2_midnight';

describe('signalPhysics', () => {
  it('classifies the three temporal bands accurately', () => {
    expect(getBandForFrequency(90.6)).toBe('PAST');
    expect(getBandForFrequency(96.8)).toBe('PRESENT');
    expect(getBandForFrequency(105.4)).toBe('PRE_ECHO');
  });

  it('computes shortest circular azimuth delta across 0/360 seam', () => {
    expect(angularDeltaDeg(355, 5)).toBe(10);
    expect(angularDeltaDeg(10, 350)).toBe(20);
    expect(angularDeltaDeg(90, 270)).toBe(180);
  });

  it('locks onto Borealis-2 only when frequency, azimuth, and filter align', () => {
    const breakers = {
      mainPower: true,
      deskLamp: true,
      cabinHeater: true,
      highGainAmp: false,
    };

    const locked = evaluateAllSignals(
      SHIFT_1_BOREALIS.signals,
      { frequencyKHz: 96.8, azimuthDeg: 118, filterValue: 0.52 },
      breakers,
      [],
    );
    expect(locked.strongest?.signal.id).toBe('s1-present-borealis');
    expect(locked.strongest?.isLocked).toBe(true);
    expect(locked.strongest?.clarity).toBeGreaterThan(0.95);

    const wrongAz = evaluateAllSignals(
      SHIFT_1_BOREALIS.signals,
      { frequencyKHz: 96.8, azimuthDeg: 300, filterValue: 0.52 },
      breakers,
      [],
    );
    expect(wrongAz.strongest?.isLocked).toBe(false);
  });

  it('caps weak signals without High-Gain Amp and unlocks them with High-Gain', () => {
    const offGain = evaluateAllSignals(
      SHIFT_2_MIDNIGHT.signals,
      { frequencyKHz: 106.8, azimuthDeg: 355, filterValue: 0.72 },
      { mainPower: true, deskLamp: true, cabinHeater: true, highGainAmp: false },
      [],
    );
    expect(offGain.strongest?.gainCapped).toBe(true);
    expect(offGain.strongest?.isLocked).toBe(false);
    expect(offGain.strongest?.clarity).toBeLessThanOrEqual(0.35);

    const onGain = evaluateAllSignals(
      SHIFT_2_MIDNIGHT.signals,
      { frequencyKHz: 106.8, azimuthDeg: 355, filterValue: 0.72 },
      { mainPower: true, deskLamp: false, cabinHeater: true, highGainAmp: true },
      [],
    );
    expect(onGain.strongest?.gainCapped).toBe(false);
    expect(onGain.strongest?.isLocked).toBe(true);
  });

  it('progressively unmasks static transcript as clarity rises', () => {
    const sample = '北极光二号正在驶向石拱桥';
    expect(maskTranscriptByClarity(sample, 0.1)).toContain('纯白噪声');
    expect(maskTranscriptByClarity(sample, 0.9)).toBe(sample);
  });
});
