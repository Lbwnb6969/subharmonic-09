import { clamp } from './signalPhysics';
import type { BreakerState } from './types';

export const MAX_POWER_WATTS = 100;
export const POWER_LOAD = {
  mainReceiver: 30,
  deskLamp: 20,
  cabinHeater: 25,
  highGainAmp: 45,
} as const;

export function calculatePowerWatts(breakers: BreakerState): number {
  if (!breakers.mainPower) return 0;
  let total = POWER_LOAD.mainReceiver;
  if (breakers.deskLamp) total += POWER_LOAD.deskLamp;
  if (breakers.cabinHeater) total += POWER_LOAD.cabinHeater;
  if (breakers.highGainAmp) total += POWER_LOAD.highGainAmp;
  return total;
}

export interface BreakerToggleResult {
  breakers: BreakerState;
  powerWatts: number;
  overloaded: boolean;
  warning: string | null;
}

export function applyBreakerToggle(
  current: BreakerState,
  target: keyof BreakerState,
): BreakerToggleResult {
  if (target === 'mainPower') {
    const nextMain = !current.mainPower;
    if (!nextMain) {
      const next: BreakerState = {
        mainPower: false,
        deskLamp: false,
        cabinHeater: false,
        highGainAmp: false,
      };
      return { breakers: next, powerWatts: 0, overloaded: false, warning: null };
    }
    // Warm startup defaults: lamp & heater ON, high-gain OFF (75W / 100W)
    const next: BreakerState = {
      mainPower: true,
      deskLamp: true,
      cabinHeater: true,
      highGainAmp: false,
    };
    return {
      breakers: next,
      powerWatts: calculatePowerWatts(next),
      overloaded: false,
      warning: null,
    };
  }

  if (!current.mainPower) {
    return {
      breakers: current,
      powerWatts: 0,
      overloaded: false,
      warning: '主电源未闭合，无法操作分路断路器。',
    };
  }

  const candidate: BreakerState = {
    ...current,
    [target]: !current[target],
  };
  const candidateWatts = calculatePowerWatts(candidate);

  if (candidateWatts > MAX_POWER_WATTS) {
    return {
      breakers: current,
      powerWatts: calculatePowerWatts(current),
      overloaded: true,
      warning: `负载超限 (${candidateWatts}W / ${MAX_POWER_WATTS}W)！开启高增益前，请先关闭【钨丝台灯】或【电暖器】。`,
    };
  }

  return {
    breakers: candidate,
    powerWatts: candidateWatts,
    overloaded: false,
    warning: null,
  };
}

export interface EnvironmentTickInput {
  dtSeconds: number;
  breakers: BreakerState;
  cabinTempC: number;
  frostLevel: number;
  driftEmf: number;
  baselineEmf: number;
  ambientTempC: number;
  lockedOnAnomaly: boolean;
  breachActive: boolean;
}

export interface EnvironmentTickOutput {
  cabinTempC: number;
  frostLevel: number;
  driftEmf: number;
}

export function stepStationEnvironment(input: EnvironmentTickInput): EnvironmentTickOutput {
  const { dtSeconds, breakers, ambientTempC, baselineEmf, lockedOnAnomaly, breachActive } = input;

  // Thermal model: heater warms cabin toward +18.5°C, off cools toward outside alpine air
  const targetTemp = breakers.mainPower && breakers.cabinHeater ? 18.5 : ambientTempC;
  const thermalRate = breakers.cabinHeater ? 0.14 : 0.085;
  const cabinTempC = clamp(
    input.cabinTempC + (targetTemp - input.cabinTempC) * Math.min(1, dtSeconds * thermalRate),
    ambientTempC,
    22,
  );

  // Frost grows visibly on glass below +5°C and melts above +8°C
  let frostDelta = 0;
  if (breachActive) {
    frostDelta = 0.25 * dtSeconds;
  } else if (cabinTempC < 5) {
    frostDelta = (0.04 + (5 - cabinTempC) * 0.008) * dtSeconds;
  } else if (cabinTempC > 8) {
    frostDelta = -0.09 * dtSeconds;
  }
  const frostLevel = clamp(input.frostLevel + frostDelta, 0, 1);

  // Drift EMF rises when High-Gain is active or locked onto Pre-Echo / Mimic carrier
  let targetEmf = baselineEmf;
  if (breakers.mainPower && breakers.highGainAmp) targetEmf += 18;
  if (lockedOnAnomaly) targetEmf += 16;
  if (breachActive) targetEmf = 100;
  targetEmf = clamp(targetEmf, 0, 100);

  const emfRate = breachActive ? 0.9 : 0.22;
  const driftEmf = clamp(
    input.driftEmf + (targetEmf - input.driftEmf) * Math.min(1, dtSeconds * emfRate),
    0,
    100,
  );

  return { cabinTempC, frostLevel, driftEmf };
}

export function formatStationClock(clockMinutes: number): string {
  const total = Math.floor(clockMinutes) % (24 * 60);
  const normalized = total < 0 ? total + 24 * 60 : total;
  const hours = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function parseClockToMinutes(clockStr: string): number {
  const [h, m] = clockStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
