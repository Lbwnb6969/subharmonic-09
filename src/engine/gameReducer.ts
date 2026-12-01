import {
  clamp,
  evaluateAllSignals,
  FREQ_MAX,
  FREQ_MIN,
  normalizeAzimuth,
} from './signalPhysics';
import {
  applyBreakerToggle,
  calculatePowerWatts,
  formatStationClock,
  parseClockToMinutes,
  stepStationEnvironment,
} from './stationSimulation';
import { isPlaybackDecodingEncoding } from './tapeDecoder';
import type { GameAction, GameState, LogEntry, RecordedTape, ShiftDefinition } from './types';

function makeLog(clock: string, tone: LogEntry['tone'], text: string, suffix: string): LogEntry {
  return {
    id: `${clock}-${suffix}-${text.slice(0, 10)}`,
    clock,
    tone,
    text,
  };
}

export function createInitialGameState(shifts: ShiftDefinition[], shiftIndex = 0): GameState {
  const shift = shifts[shiftIndex] ?? shifts[0];
  const startMinutes = parseClockToMinutes(shift.startClock);
  const powerOnByDefault = shiftIndex > 0;
  const breakers = powerOnByDefault
    ? { mainPower: true, deskLamp: true, cabinHeater: true, highGainAmp: false }
    : { mainPower: false, deskLamp: false, cabinHeater: false, highGainAmp: false };

  return {
    currentShiftIndex: shiftIndex,
    clockMinutes: startMinutes,
    breakers,
    powerWatts: calculatePowerWatts(breakers),
    powerTrippedWarning: null,
    cabinTempC: powerOnByDefault ? 16.5 : 4.2,
    frostLevel: powerOnByDefault ? 0.12 : 0.42,
    driftEmf: shift.initialEmf,
    tuner: {
      frequencyKHz: 95.0,
      azimuthDeg: 90,
      filterValue: 0.5,
    },
    tapes: [],
    activeTapeId: null,
    tapeMode: 'STOPPED',
    tapePosition: 0,
    causalFlags: [],
    discoveredSignalIds: [],
    pinnedSectors: [],
    selectedDirectiveId: shift.relayDirectives[0]?.id ?? '',
    selectedCipherId: shift.relayCiphers[0]?.id ?? '',
    shiftResolution: null,
    activeFlares: [],
    logs: [
      makeLog(
        shift.startClock,
        'info',
        shiftIndex === 0
          ? '哨所冷机待命中。闭合右上角【MAIN 主电源】断路器启动 K-09 时频接收机。'
          : `进入 ${shift.code}：${shift.title}。检查桌上手册与最新值班便笺。`,
        'boot',
      ),
    ],
    manualOpen: false,
    lastTransmitAt: 0,
    breachActive: false,
  };
}

export function createGameReducer(shifts: ShiftDefinition[]) {
  return function gameReducer(state: GameState, action: GameAction): GameState {
    const shift = shifts[state.currentShiftIndex] ?? shifts[0];
    const clockStr = formatStationClock(state.clockMinutes);

    switch (action.type) {
      case 'TOGGLE_BREAKER': {
        const res = applyBreakerToggle(state.breakers, action.breaker);
        const nextLogs = [...state.logs];

        if (res.overloaded && res.warning) {
          nextLogs.unshift(makeLog(clockStr, 'warning', res.warning, `ovl-${nextLogs.length}`));
        } else if (action.breaker === 'mainPower' && res.breakers.mainPower) {
          nextLogs.unshift(
            makeLog(
              clockStr,
              'signal',
              '主断路器闭合，真空管预热完成。K-09 时频接收机已上线（88.0–108.0 kHz）。',
              `pwr-${nextLogs.length}`,
            ),
          );
        } else if (action.breaker === 'highGainAmp' && res.breakers.highGainAmp) {
          nextLogs.unshift(
            makeLog(
              clockStr,
              'warning',
              '高增益放大器启动：深层微弱频段已解锁，但漂移驻波场强正在上升。',
              `hg-${nextLogs.length}`,
            ),
          );
        }

        return {
          ...state,
          breakers: res.breakers,
          powerWatts: res.powerWatts,
          powerTrippedWarning: res.warning,
          logs: nextLogs.slice(0, 24),
        };
      }

      case 'CLEAR_POWER_WARNING':
        return { ...state, powerTrippedWarning: null };

      case 'SET_FREQUENCY': {
        const nextFreq = Math.round(clamp(action.value, FREQ_MIN, FREQ_MAX) * 10) / 10;
        const nextTuner = { ...state.tuner, frequencyKHz: nextFreq };
        return recordDiscoveryIfLocked(state, shift, nextTuner, clockStr);
      }

      case 'SET_AZIMUTH': {
        const nextAz = Math.round(normalizeAzimuth(action.value));
        const nextTuner = { ...state.tuner, azimuthDeg: nextAz };
        return recordDiscoveryIfLocked(state, shift, nextTuner, clockStr);
      }

      case 'SET_FILTER': {
        const nextFilter = Math.round(clamp(action.value, 0, 1) * 100) / 100;
        const nextTuner = { ...state.tuner, filterValue: nextFilter };
        return recordDiscoveryIfLocked(state, shift, nextTuner, clockStr);
      }

      case 'RECORD_CURRENT_SIGNAL': {
        if (!state.breakers.mainPower) return state;
        const summary = evaluateAllSignals(
          shift.signals,
          state.tuner,
          state.breakers,
          state.causalFlags,
        );
        const rec = summary.strongest;
        if (!rec || !rec.isLocked) {
          return {
            ...state,
            logs: [
              makeLog(
                clockStr,
                'warning',
                '无法录带：当前频段尚未稳定锁定信号（需调准频率、天线方位与滤波）。',
                `recfail-${state.logs.length}`,
              ),
              ...state.logs,
            ].slice(0, 24),
          };
        }

        const sig = rec.signal;
        // Avoid duplicating identical tape state; replace if rewritten
        const existingIdx = state.tapes.findIndex(
          (t) =>
            t.signalId === sig.id &&
            t.isRewrittenAtCapture === sig.isRewritten &&
            t.shiftId === shift.id,
        );

        const tapeIndexNum =
          existingIdx >= 0 ? existingIdx + 1 : state.tapes.length + 1;
        const tapeId =
          existingIdx >= 0
            ? state.tapes[existingIdx].id
            : `TAPE-${String(tapeIndexNum).padStart(2, '0')}`;

        const newTape: RecordedTape = {
          id: tapeId,
          label: `${tapeId} · ${sig.callsign} (${sig.frequencyKHz.toFixed(1)}kHz${sig.isRewritten ? ' ★改写后' : ''})`,
          shiftId: shift.id,
          signalId: sig.id,
          callsign: sig.callsign,
          band: sig.band,
          frequencyKHz: sig.frequencyKHz,
          azimuthDeg: sig.azimuthDeg,
          encoding: sig.encoding,
          waveformProfile: sig.waveformProfile,
          timestampLabel: sig.timestampLabel,
          rawTranscript: sig.rawTranscript,
          acousticSignatureNote: sig.acousticSignatureNote,
          isRewrittenAtCapture: sig.isRewritten,
          capturedAtClock: clockStr,
          decoded: sig.encoding === 'CLEAN',
        };

        const nextTapes =
          existingIdx >= 0
            ? state.tapes.map((t, i) => (i === existingIdx ? newTape : t))
            : [...state.tapes, newTape];

        return {
          ...state,
          tapes: nextTapes,
          activeTapeId: newTape.id,
          tapeMode: 'NORMAL_1X',
          tapePosition: 0,
          logs: [
            makeLog(
              clockStr,
              'signal',
              `已录入开盘磁带【${newTape.label}】${sig.encoding !== 'CLEAN' ? ' — 存在物理畸变，请在磁带机尝试 0.5x 或 REV 解调。' : '。'}`,
              `rec-${state.logs.length}`,
            ),
            ...state.logs,
          ].slice(0, 24),
        };
      }

      case 'SELECT_TAPE':
        return {
          ...state,
          activeTapeId: action.tapeId,
          tapeMode: action.tapeId ? 'NORMAL_1X' : 'STOPPED',
          tapePosition: 0,
        };

      case 'SET_TAPE_MODE': {
        if (!state.activeTapeId) return { ...state, tapeMode: 'STOPPED' };
        const activeTape = state.tapes.find((t) => t.id === state.activeTapeId);
        if (!activeTape) return state;

        const nowDecoded = isPlaybackDecodingEncoding(activeTape.encoding, action.mode);
        const wasDecoded = activeTape.decoded;
        const nextTapes =
          nowDecoded && !wasDecoded
            ? state.tapes.map((t) => (t.id === activeTape.id ? { ...t, decoded: true } : t))
            : state.tapes;

        const nextLogs = [...state.logs];
        if (nowDecoded && !wasDecoded && activeTape.encoding !== 'CLEAN') {
          nextLogs.unshift(
            makeLog(
              clockStr,
              'causal',
              `磁带【${activeTape.callsign}】物理破译成功！完整情报已还原。`,
              `dec-${nextLogs.length}`,
            ),
          );
        }

        return {
          ...state,
          tapes: nextTapes,
          tapeMode: action.mode,
          logs: nextLogs.slice(0, 24),
        };
      }

      case 'TOGGLE_MAP_PIN': {
        const exists = state.pinnedSectors.includes(action.sectorId);
        const pinnedSectors = exists
          ? state.pinnedSectors.filter((s) => s !== action.sectorId)
          : [...state.pinnedSectors, action.sectorId];
        return { ...state, pinnedSectors };
      }

      case 'SET_RELAY_DIRECTIVE':
        return { ...state, selectedDirectiveId: action.directiveId };

      case 'SET_RELAY_CIPHER':
        return { ...state, selectedCipherId: action.cipherId };

      case 'TRANSMIT_RELAY': {
        if (!state.breakers.mainPower) return state;
        const resolution = shift.evaluateRelay(
          {
            frequencyKHz: state.tuner.frequencyKHz,
            azimuthDeg: state.tuner.azimuthDeg,
            directiveId: state.selectedDirectiveId,
            cipherId: state.selectedCipherId,
          },
          state.causalFlags,
        );

        const nextFlags = Array.from(
          new Set([...state.causalFlags, ...resolution.causalFlagsToAdd]),
        );
        const nextFlares = resolution.flare
          ? [
              ...state.activeFlares.filter((f) => f.id !== resolution.flare!.id),
              resolution.flare,
            ]
          : state.activeFlares;

        const isBreach = resolution.tier === 'BREACH';

        return {
          ...state,
          causalFlags: nextFlags,
          shiftResolution: resolution,
          activeFlares: nextFlares,
          driftEmf: clamp(state.driftEmf + resolution.emfDelta, 0, 100),
          lastTransmitAt: action.nowMs,
          breachActive: isBreach,
          logs: [
            makeLog(
              clockStr,
              isBreach ? 'danger' : 'causal',
              `[中继发报 ${state.tuner.frequencyKHz.toFixed(1)} kHz / ${String(state.tuner.azimuthDeg).padStart(3, '0')}°] ${resolution.title} — ${resolution.futureRewriteHint}`,
              `tx-${state.logs.length}`,
            ),
            ...state.logs,
          ].slice(0, 24),
        };
      }

      case 'TICK_SIMULATION': {
        const dt = clamp(action.dtSeconds, 0, 1);
        const summary = evaluateAllSignals(
          shift.signals,
          state.tuner,
          state.breakers,
          state.causalFlags,
        );
        const lockedOnAnomaly = Boolean(
          summary.strongest?.isLocked &&
            (summary.strongest.signal.band === 'PRE_ECHO' ||
              summary.strongest.signal.waveformProfile === 'MIMIC_DEAD_SINE'),
        );

        const baselineEmf =
          shift.initialEmf +
          (state.shiftResolution ? Math.max(0, state.shiftResolution.emfDelta) : 0);

        const env = stepStationEnvironment({
          dtSeconds: dt,
          breakers: state.breakers,
          cabinTempC: state.cabinTempC,
          frostLevel: state.frostLevel,
          driftEmf: state.driftEmf,
          baselineEmf,
          ambientTempC: shift.ambientTempC,
          lockedOnAnomaly,
          breachActive: state.breachActive,
        });

        let tapePosition = state.tapePosition;
        if (state.activeTapeId && state.tapeMode !== 'STOPPED') {
          const speed =
            state.tapeMode === 'NORMAL_1X'
              ? 0.08
              : state.tapeMode === 'HALF_05X'
                ? 0.04
                : -0.07;
          tapePosition = (tapePosition + speed * dt + 1) % 1;
        }

        return {
          ...state,
          clockMinutes: state.clockMinutes + dt * 0.12, // gentle atmospheric clock progression
          cabinTempC: env.cabinTempC,
          frostLevel: env.frostLevel,
          driftEmf: env.driftEmf,
          tapePosition,
        };
      }

      case 'ADVANCE_SHIFT': {
        const nextIndex = state.currentShiftIndex + 1;
        if (nextIndex >= shifts.length) return state;
        const nextShift = shifts[nextIndex];
        return {
          ...state,
          currentShiftIndex: nextIndex,
          clockMinutes: parseClockToMinutes(nextShift.startClock),
          shiftResolution: null,
          breachActive: false,
          selectedDirectiveId: nextShift.relayDirectives[0]?.id ?? '',
          selectedCipherId: nextShift.relayCiphers[0]?.id ?? '',
          driftEmf: Math.max(state.driftEmf, nextShift.initialEmf),
          logs: [
            makeLog(
              nextShift.startClock,
              'warning',
              `进入 ${nextShift.code}：${nextShift.title}。暴风雪加剧，室外气温降至 ${nextShift.ambientTempC}°C。`,
              `adv-${state.logs.length}`,
            ),
            ...state.logs,
          ].slice(0, 24),
        };
      }

      case 'RETRY_SHIFT': {
        const currentShift = shifts[state.currentShiftIndex] ?? shifts[0];
        // Strip causal flags that belong to this shift so player can cleanly replay it
        const shiftFlagPrefix = `${currentShift.id}_`;
        const keptFlags = state.causalFlags.filter((f) => !f.startsWith(shiftFlagPrefix));
        return {
          ...state,
          clockMinutes: parseClockToMinutes(currentShift.startClock),
          causalFlags: keptFlags,
          shiftResolution: null,
          breachActive: false,
          driftEmf: currentShift.initialEmf,
          cabinTempC: 15.5,
          frostLevel: 0.15,
          activeFlares: state.activeFlares.filter((f) => !f.id.startsWith(shiftFlagPrefix)),
          logs: [
            makeLog(
              currentShift.startClock,
              'info',
              `已回溯至 ${currentShift.code} 起始节点，重新校准时间线。`,
              `retry-${state.logs.length}`,
            ),
            ...state.logs,
          ].slice(0, 24),
        };
      }

      case 'RESET_GAME':
        return createInitialGameState(shifts, 0);

      case 'SET_MANUAL_OPEN':
        return { ...state, manualOpen: action.open };

      default:
        return state;
    }
  };
}

function recordDiscoveryIfLocked(
  state: GameState,
  shift: ShiftDefinition,
  nextTuner: GameState['tuner'],
  clockStr: string,
): GameState {
  const summary = evaluateAllSignals(
    shift.signals,
    nextTuner,
    state.breakers,
    state.causalFlags,
  );
  const strongest = summary.strongest;
  if (
    strongest &&
    strongest.isLocked &&
    !state.discoveredSignalIds.includes(strongest.signal.id)
  ) {
    return {
      ...state,
      tuner: nextTuner,
      discoveredSignalIds: [...state.discoveredSignalIds, strongest.signal.id],
      logs: [
        makeLog(
          clockStr,
          'signal',
          `锁定新信号源：${strongest.signal.callsign} (${strongest.signal.frequencyKHz.toFixed(1)} kHz / ${String(strongest.signal.azimuthDeg).padStart(3, '0')}°) — 方位 ${strongest.signal.sectorId}。`,
          `disc-${strongest.signal.id}`,
        ),
        ...state.logs,
      ].slice(0, 24),
    };
  }
  return { ...state, tuner: nextTuner };
}
