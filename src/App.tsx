import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { radioAudio } from './audio/radioAudioEngine';
import { AlpineViewport } from './components/AlpineViewport';
import { AnalogMeter } from './components/AnalogMeter';
import { BreakerPanel } from './components/BreakerPanel';
import { DecoderTeletype } from './components/DecoderTeletype';
import { FieldManualDrawer } from './components/FieldManualDrawer';
import { OscilloscopeCRT } from './components/OscilloscopeCRT';
import { RelayTransmitter } from './components/RelayTransmitter';
import { RotaryKnob } from './components/RotaryKnob';
import { TapeDeck } from './components/TapeDeck';
import { ValleyTopoMap } from './components/ValleyTopoMap';
import { SHIFTS } from './content/shifts';
import { createGameReducer, createInitialGameState } from './engine/gameReducer';
import {
  evaluateAllSignals,
  FREQ_MAX,
  FREQ_MIN,
  getBandForFrequency,
} from './engine/signalPhysics';
import { formatStationClock } from './engine/stationSimulation';

import { readFrame, sealFrame } from './engine/blackBox';

const reelKey = 'K09.blackbox.1';
function loadReel() {
  try {
    return readFrame(localStorage.getItem(reelKey), SHIFTS.length) ?? createInitialGameState(SHIFTS);
  } catch {
    return createInitialGameState(SHIFTS);
  }
}

export const App: React.FC = () => {
  const reducer = useMemo(() => createGameReducer(SHIFTS), []);
  const [state, dispatch] = useReducer(reducer, undefined, loadReel);
  const [muted, setMuted] = useState(false);

  const latest = useRef(state);
  latest.current = state;
  const [writeFault, setWriteFault] = useState(false);
  useEffect(() => {
    function save() {
      try { localStorage.setItem(reelKey, sealFrame(latest.current)); setWriteFault(false); }
      catch { setWriteFault(true); }
    }
    save();
    const timer = window.setInterval(save, 5000);
    window.addEventListener('pagehide', save);
    return () => { window.clearInterval(timer); window.removeEventListener('pagehide', save); };
  }, [state.history, state.tapes, state.pinnedSectors, state.currentShiftIndex]);

  const shift = SHIFTS[state.currentShiftIndex] ?? SHIFTS[0];
  const currentBand = getBandForFrequency(state.tuner.frequencyKHz);

  const receptionSummary = useMemo(
    () =>
      evaluateAllSignals(
        shift.signals,
        state.tuner,
        state.breakers,
        state.causalFlags,
      ),
    [shift.signals, state.tuner, state.breakers, state.causalFlags],
  );

  const strongest = receptionSummary.strongest;
  const isLocked = Boolean(strongest?.isLocked);

  // Continuous 10Hz physics tick (thermal, frost, EMF, tape reel motion, clock)
  useEffect(() => {
    const id = window.setInterval(() => {
      dispatch({ type: 'TICK_SIMULATION', dtSeconds: 0.1 });
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  // Push live state snapshot to procedural Web Audio synthesizer
  useEffect(() => {
    radioAudio.update({
      powered: state.breakers.mainPower,
      muted,
      clarity: strongest?.clarity ?? 0,
      nearestCarrierOffsetKHz: receptionSummary.nearestCarrierOffsetKHz,
      nearestCarrierStrength: receptionSummary.nearestCarrierStrength,
      band: currentBand,
      strongest,
      frostLevel: state.frostLevel,
      driftEmf: state.driftEmf,
      tapeMode: state.tapeMode,
      breachActive: state.breachActive,
    });
  }, [
    state.breakers.mainPower,
    muted,
    strongest,
    receptionSummary.nearestCarrierOffsetKHz,
    receptionSummary.nearestCarrierStrength,
    currentBand,
    state.frostLevel,
    state.driftEmf,
    state.tapeMode,
    state.breachActive,
  ]);

  // Tactile keyboard shortcuts for fluid desk operation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLButtonElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'm') {
        dispatch({ type: 'SET_MANUAL_OPEN', open: !state.manualOpen });
        return;
      }
      if (key === 'escape' && state.manualOpen) {
        dispatch({ type: 'SET_MANUAL_OPEN', open: false });
        return;
      }
      if (!state.breakers.mainPower) return;

      radioAudio.ensureStarted();
      const fast = e.shiftKey;
      if (key === 'a' || key === 'arrowleft') {
        e.preventDefault();
        radioAudio.playKnobTick();
        dispatch({
          type: 'SET_FREQUENCY',
          value: state.tuner.frequencyKHz - (fast ? 0.5 : 0.1),
        });
      } else if (key === 'd' || key === 'arrowright') {
        e.preventDefault();
        radioAudio.playKnobTick();
        dispatch({
          type: 'SET_FREQUENCY',
          value: state.tuner.frequencyKHz + (fast ? 0.5 : 0.1),
        });
      } else if (key === 'q') {
        e.preventDefault();
        radioAudio.playKnobTick();
        dispatch({
          type: 'SET_AZIMUTH',
          value: state.tuner.azimuthDeg - (fast ? 10 : 1),
        });
      } else if (key === 'e') {
        e.preventDefault();
        radioAudio.playKnobTick();
        dispatch({
          type: 'SET_AZIMUTH',
          value: state.tuner.azimuthDeg + (fast ? 10 : 1),
        });
      } else if (key === 'w') {
        e.preventDefault();
        radioAudio.playKnobTick();
        dispatch({
          type: 'SET_FILTER',
          value: state.tuner.filterValue + (fast ? 0.08 : 0.02),
        });
      } else if (key === 's') {
        e.preventDefault();
        radioAudio.playKnobTick();
        dispatch({
          type: 'SET_FILTER',
          value: state.tuner.filterValue - (fast ? 0.08 : 0.02),
        });
      } else if (key === 'r' && isLocked) {
        e.preventDefault();
        radioAudio.playTapeClunk('REC');
        dispatch({ type: 'RECORD_CURRENT_SIGNAL' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.breakers.mainPower, state.manualOpen, state.tuner, isLocked]);

  const freqPct = ((state.tuner.frequencyKHz - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 100;
  const clockDisplay = formatStationClock(state.clockMinutes);

  const shellModeClass = !state.breakers.mainPower
    ? 'cold-standby'
    : state.breachActive
      ? 'breach-mode'
      : state.breakers.deskLamp
        ? 'lamp-lit'
        : 'dark-room';

  const handleScalePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!state.breakers.mainPower) return;
    radioAudio.ensureStarted();
    const rect = e.currentTarget.getBoundingClientRect();
    const updateFromClientX = (cx: number) => {
      const ratio = Math.max(0, Math.min(1, (cx - rect.left) / rect.width));
      const freq = FREQ_MIN + ratio * (FREQ_MAX - FREQ_MIN);
      radioAudio.playKnobTick();
      dispatch({ type: 'SET_FREQUENCY', value: freq });
    };
    updateFromClientX(e.clientX);
    const onMove = (ev: PointerEvent) => updateFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className={`station-shell ${shellModeClass}`}>
      <div className="ambient-lamp-glow" />

      {/* Top Hardware Nameplate & Status Strip */}
      <header className="station-topbar">
        <div className="station-brand">
          <span className="brand-rivet" />
          <div>
            <h1>余波九号站 · SUB-HARMONIC 09</h1>
            <div className="brand-sub">
              KALTENTHAL GEOMAGNETIC WATCHPOST · {shift.code}《{shift.title}》 · {shift.dateLabel}
            </div>
          </div>
        </div>

        <div className="topbar-instruments">
          <label className="recorder-plate">BX-09 · {writeFault ? '写头故障' : '黑匣子'}
            <select aria-label="黑匣子卷轴" value="" onChange={e => {
              if (e.target.value === 'blank') dispatch({ type: 'RESET_GAME' });
              else dispatch({ type: 'REWIND', index: Number(e.target.value) });
            }}>
              <option value="">调卷 / 已封存 {state.history.length} 件</option>
              {SHIFTS.slice(0, state.currentShiftIndex + 1).map(s =>
                <option key={s.id} value={s.index}>回卷 · {s.code}</option>)}
              <option value="blank">换空白卷 · 清除全部档案</option>
            </select>
          </label>
          <div className="nixie-clock" title="哨所值班时钟">
            <span className="nixie-label">LOCAL</span>
            <span className="nixie-digits">{clockDisplay}</span>
          </div>

          <button
            type="button"
            className="topbar-btn manual-trigger"
            onClick={() => dispatch({ type: 'SET_MANUAL_OPEN', open: true })}
          >
            📖 值班档案与操作规程 [M]
          </button>

          <button
            type="button"
            className={`topbar-btn ${muted ? 'muted' : ''}`}
            onClick={() => {
              radioAudio.ensureStarted();
              setMuted((m) => !m);
            }}
          >
            {muted ? '🔇 声道静音' : '🔊 实时短波拟音'}
          </button>
        </div>
      </header>

      {/* Main 3-Column Diegetic Hardware Console */}
      <main className="console-grid">
        {/* LEFT COLUMN: External World (Alpine Window + Topographic Map + Desk Note) */}
        <section className="console-col col-left">
          <AlpineViewport
            frostLevel={state.frostLevel}
            driftEmf={state.driftEmf}
            deskLampOn={state.breakers.deskLamp}
            mainPowerOn={state.breakers.mainPower}
            ambientTempC={shift.ambientTempC}
            cabinTempC={state.cabinTempC}
            flares={state.activeFlares}
            lastTransmitAt={state.lastTransmitAt}
            breachActive={state.breachActive}
            shiftIndex={state.currentShiftIndex}
          />

          <ValleyTopoMap lakePulse={shift.id === 'shift3'}
            azimuthDeg={state.tuner.azimuthDeg}
            powered={state.breakers.mainPower}
            pinnedSectors={state.pinnedSectors}
            onTogglePin={(sectorId) => dispatch({ type: 'TOGGLE_MAP_PIN', sectorId })}
          />

          {state.history.some(record => record.shiftId === 'shift5') && <details className="archive-sheet">
            <summary>事故调查卷宗 · 留存副本</summary>
            {state.history.filter(record => record.shiftId === 'shift5').map((record,i) =>
              <details key={i}><summary>第 {i+1} 号 · {record.title}</summary><p>{record.summary}</p></details>)}
          </details>}
          {/* Compact Pinned Desk Shift Memo */}
          <div className="instrument-panel memo-card">
            <div className="panel-header">
              <span className="panel-code">MEMO · {shift.briefingMemoTitle}</span>
              <button
                type="button"
                className="link-micro-btn"
                onClick={() => dispatch({ type: 'SET_MANUAL_OPEN', open: true })}
              >
                展开全卷 →
              </button>
            </div>
            {shift.id === 'shift4' && strongest?.isLocked && strongest.signal.id === 'loop-gate' && (
              <p className="carbon-copy">外闸送来的复写联 · {state.checkpoints[3]?.logs.find(l => l.text.startsWith('[中继发报'))?.text ?? '落款：九号站值班员'}</p>
            )}
            <ul className="desk-memo-list">
              {shift.memoNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* CENTER COLUMN: K-09 Chronophonic Receiver (CRT + Meters + Band Scale + Knobs + Teletype) */}
        <section className="console-col col-center">
          <div className="instrument-panel receiver-chassis">
            <div className="panel-header">
              <span className="panel-code">K-09 CHRONOPHONIC RECEIVER · 双踪时频接收主机</span>
              <span className="panel-meta">
                {!state.breakers.mainPower
                  ? 'STANDBY'
                  : isLocked
                    ? '● CARRIER LOCKED'
                    : 'SCANNING 88–108 kHz'}
              </span>
            </div>

            <OscilloscopeCRT
              powered={state.breakers.mainPower}
              reception={strongest}
              band={currentBand}
              frequencyKHz={state.tuner.frequencyKHz}
              driftEmf={state.driftEmf}
              breachActive={state.breachActive}
              highGainOn={state.breakers.highGainAmp}
            />

            {/* Backlit Analog Moving-Coil Gauges */}
            <div className="meters-row">
              {(() => {
                const rawDb = Math.round(strongest?.strengthDb ?? -60);
                const dbVal = Object.is(rawDb, -0) ? 0 : rawDb;
                const dbText = dbVal > 0 ? `+${dbVal} dB` : `${dbVal} dB`;
                return (
                  <AnalogMeter
                    label="SIGNAL dB"
                    value={strongest?.strengthDb ?? -60}
                    min={-60}
                    max={6}
                    displayText={dbText}
                    powered={state.breakers.mainPower}
                  />
                );
              })()}
              <AnalogMeter
                label="DRIFT EMF"
                value={state.driftEmf}
                min={0}
                max={100}
                displayText={`${Math.round(state.driftEmf)} μT`}
                dangerAbove={62}
                powered={state.breakers.mainPower}
              />
              <AnalogMeter
                label="CABIN °C"
                value={state.cabinTempC}
                min={-25}
                max={25}
                displayText={`${state.cabinTempC.toFixed(1)} °C`}
                dangerBelow={4}
                powered={state.breakers.mainPower}
              />
            </div>

            {/* Interactive Illuminated Slide-Rule Frequency Scale */}
            <div
              className={`band-scale-rail ${state.breakers.mainPower ? '' : 'off'}`}
              onPointerDown={handleScalePointer}
              title="点击或横向拖动游标快速扫频"
            >
              <div className="band-zone zone-past">
                <span>88–94 过往回波</span>
              </div>
              <div className="band-zone zone-present">
                <span>94–102 现世实频</span>
              </div>
              <div className="band-zone zone-future">
                <span>102–108 先兆预波</span>
              </div>
              {/* Subtle discovered signal notches on the glass scale */}
              {state.breakers.mainPower &&
                shift.signals
                  .filter((s) => state.discoveredSignalIds.includes(s.id))
                  .map((s) => {
                    const p = ((s.frequencyKHz - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 100;
                    return (
                      <span
                        key={s.id}
                        className="discovered-notch"
                        style={{ left: `${p}%` }}
                        title={`已发现：${s.callsign} (${s.frequencyKHz.toFixed(1)} kHz)`}
                      />
                    );
                  })}
              <div className="scale-needle" style={{ left: `${freqPct}%` }} />
            </div>

            {/* 3 Heavy Knurled Rotary Controls */}
            <div className="knobs-bank">
              <RotaryKnob
                label="主频 FREQ"
                sublabel="A / D"
                value={state.tuner.frequencyKHz}
                min={FREQ_MIN}
                max={FREQ_MAX}
                step={0.1}
                fineStep={0.1}
                displayValue={state.tuner.frequencyKHz.toFixed(1)}
                unit=" kHz"
                accentColor={
                  currentBand === 'PAST'
                    ? '#74d7eb'
                    : currentBand === 'PRE_ECHO'
                      ? '#ff9442'
                      : '#ffbe47'
                }
                disabled={!state.breakers.mainPower}
                onChange={(v) => dispatch({ type: 'SET_FREQUENCY', value: v })}
              />

              <RotaryKnob
                label="天线方位 AZIMUTH"
                sublabel="Q / E"
                value={state.tuner.azimuthDeg}
                min={0}
                max={360}
                step={1}
                fineStep={1}
                wrap
                displayValue={String(state.tuner.azimuthDeg).padStart(3, '0')}
                unit="°"
                accentColor="#ffbe47"
                disabled={!state.breakers.mainPower}
                onChange={(v) => dispatch({ type: 'SET_AZIMUTH', value: v })}
              />

              <RotaryKnob
                label="带通滤波 FILTER"
                sublabel="W / S"
                value={state.tuner.filterValue}
                min={0}
                max={1}
                step={0.02}
                fineStep={0.01}
                displayValue={state.tuner.filterValue.toFixed(2)}
                accentColor="#7ad99b"
                disabled={!state.breakers.mainPower}
                onChange={(v) => dispatch({ type: 'SET_FILTER', value: v })}
              />
            </div>

            {/* Live Acoustic Teletype Decoder */}
            <DecoderTeletype
              powered={state.breakers.mainPower}
              band={currentBand}
              frequencyKHz={state.tuner.frequencyKHz}
              reception={strongest}
            />
          </div>

          {/* Station Watch Log Strip */}
          <div className="instrument-panel log-panel">
            <div className="panel-header">
              <span className="panel-code">WATCH LOG · 值班电传流水</span>
              <span className="panel-meta">
                已锁定 {state.discoveredSignalIds.length} 处频点
              </span>
            </div>
            <div className="log-scroll">
              {state.logs.map((entry, index) => (
                <div key={entry.id + index} className={`log-line tone-${entry.tone}`}>
                  <span className="log-clock">[{entry.clock}]</span>
                  <span className="log-text">{entry.text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Power Breakers + Nagra Tape Deck + Causal Relay Transmitter */}
        <section className="console-col col-right">
          <BreakerPanel
            breakers={state.breakers}
            powerWatts={state.powerWatts}
            warning={state.powerTrippedWarning}
            onToggle={(breaker) => dispatch({ type: 'TOGGLE_BREAKER', breaker })}
          />

          <TapeDeck
            powered={state.breakers.mainPower}
            canRecord={isLocked}
            tapes={state.tapes}
            activeTapeId={state.activeTapeId}
            tapeMode={state.tapeMode}
            tapePosition={state.tapePosition}
            onRecord={() => dispatch({ type: 'RECORD_CURRENT_SIGNAL' })}
            onSelectTape={(tapeId) => dispatch({ type: 'SELECT_TAPE', tapeId })}
            onSetMode={(mode) => dispatch({ type: 'SET_TAPE_MODE', mode })}
          />

          <RelayTransmitter
            powered={state.breakers.mainPower}
            shift={shift}
            hasNextShift={state.currentShiftIndex + 1 < SHIFTS.length}
            tuner={state.tuner}
            selectedDirectiveId={state.selectedDirectiveId}
            selectedCipherId={state.selectedCipherId}
            resolution={state.shiftResolution}
            onSelectDirective={(directiveId) =>
              dispatch({ type: 'SET_RELAY_DIRECTIVE', directiveId })
            }
            onSelectCipher={(cipherId) => dispatch({ type: 'SET_RELAY_CIPHER', cipherId })}
            onTransmit={() =>
              dispatch({ type: 'TRANSMIT_RELAY', nowMs: performance.now() })
            }
            onRetryShift={() => dispatch({ type: 'RETRY_SHIFT' })}
            onAdvanceShift={() => dispatch({ type: 'ADVANCE_SHIFT' })}
          />
        </section>
      </main>

      <FieldManualDrawer
        open={state.manualOpen}
        shift={shift}
        onClose={() => dispatch({ type: 'SET_MANUAL_OPEN', open: false })}
      />
    </div>
  );
};
