import React, { useEffect, useRef, useState } from 'react';
import { radioAudio } from '../audio/radioAudioEngine';
import type { ShiftDefinition, ShiftResolution, TunerState } from '../engine/types';

interface RelayTransmitterProps {
  powered: boolean;
  shift: ShiftDefinition;
  hasNextShift: boolean;
  tuner: TunerState;
  selectedDirectiveId: string;
  selectedCipherId: string;
  resolution: ShiftResolution | null;
  onSelectDirective: (id: string) => void;
  onSelectCipher: (id: string) => void;
  onTransmit: () => void;
  onRetryShift: () => void;
  onAdvanceShift: () => void;
}

export const RelayTransmitter: React.FC<RelayTransmitterProps> = ({
  powered,
  shift,
  hasNextShift,
  tuner,
  selectedDirectiveId,
  selectedCipherId,
  resolution,
  onSelectDirective,
  onSelectCipher,
  onTransmit,
  onRetryShift,
  onAdvanceShift,
}) => {
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const holdingRef = useRef(false);

  const stopHold = () => {
    holdingRef.current = false;
    if (holdTimerRef.current !== null) {
      cancelAnimationFrame(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  useEffect(() => () => stopHold(), []);

  const startHold = () => {
    if (!powered || resolution) return;
    radioAudio.ensureStarted();
    holdingRef.current = true;
    const startMs = performance.now();
    const durationMs = 680; // Crisp tactile hold ritual (~0.68s)

    const step = (now: number) => {
      if (!holdingRef.current) return;
      const pct = Math.min(1, (now - startMs) / durationMs);
      setHoldProgress(pct);
      if (pct >= 1) {
        stopHold();
        radioAudio.playTransmitBurst();
        onTransmit();
      } else {
        holdTimerRef.current = requestAnimationFrame(step);
      }
    };
    holdTimerRef.current = requestAnimationFrame(step);
  };

  return (
    <div className="instrument-panel relay-panel">
      <div className="panel-header">
        <span className="panel-code">TX-RELAY · 因果中继发报台</span>
        <span className="panel-meta">
          TX {tuner.frequencyKHz.toFixed(1)} kHz / {String(tuner.azimuthDeg).padStart(3, '0')}°
        </span>
      </div>

      {!resolution ? (
        <div className="relay-form">
          <div className="relay-target-strip">
            <span>当前天线指向将作为发报通道：</span>
            <strong>
              {tuner.frequencyKHz.toFixed(1)} kHz · {String(tuner.azimuthDeg).padStart(3, '0')}°
            </strong>
          </div>

          <div className="relay-group">
            <label className="relay-label">1. 选择中继指令 / 行动指令</label>
            <div className="relay-options">
              {shift.relayDirectives.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!powered}
                  className={`relay-opt-btn ${selectedDirectiveId === opt.id ? 'selected' : ''}`}
                  onClick={() => {
                    radioAudio.playKnobTick();
                    onSelectDirective(opt.id);
                  }}
                >
                  <span className="opt-main">{opt.label}</span>
                  <span className="opt-sub">{opt.sublabel}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="relay-group">
            <label className="relay-label">2. 附带核验暗语（防伪口令）</label>
            <div className="relay-cipher-row">
              {shift.relayCiphers.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!powered}
                  className={`relay-cipher-btn ${selectedCipherId === opt.id ? 'selected' : ''}`}
                  onClick={() => {
                    radioAudio.playKnobTick();
                    onSelectCipher(opt.id);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!powered}
            className={`tx-key-btn ${holdProgress > 0 ? 'charging' : ''}`}
            onPointerDown={startHold}
            onPointerUp={stopHold}
            onPointerLeave={stopHold}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                e.preventDefault();
                startHold();
              }
            }}
            onKeyUp={stopHold}
          >
            <span
              className="tx-charge-bar"
              style={{ width: `${Math.round(holdProgress * 100)}%` }}
            />
            <span className="tx-key-label">
              {holdProgress > 0
                ? '正在向冷杉谷发射载波脉冲……'
                : '按住发报电键 · HOLD TO TRANSMIT'}
            </span>
          </button>
        </div>
      ) : (
        <div className={`resolution-card ${shift.index >= 2 ? 'archive-sheet' : ''} tier-${resolution.tier.toLowerCase()}`}>
          {shift.id === 'shift5' && <header className="file-letterhead">冷杉谷事故调查最终报告<br/><small>档号 K-09 / 1983 · 签发正本</small></header>}
          <div className="res-badge">
            {shift.index >= 2 ? (shift.id === 'shift5' ? '调查组值班室 · 结案存查' : '九号站 · 中继收报回执') : resolution.tier === 'PERFECT'
              ? '★ 因果改写完成'
              : resolution.tier === 'PARTIAL'
                ? '◆ 局部因果偏移'
                : resolution.tier === 'BREACH'
                  ? '⚠ 站内气密突破'
                  : '✕ 悲剧已发生'}
          </div>
          <h3 className="res-title">{resolution.title}</h3>
          <p className="res-summary">{resolution.summary}</p>
          <p className="res-hint">{resolution.futureRewriteHint}</p>

          <div className="res-actions">
            <button type="button" className="res-btn secondary" onClick={onRetryShift}>
              ↺ 黑匣子回卷 · 本班卷首
            </button>
            {resolution.allowsAdvance && hasNextShift && (
              <button type="button" className="res-btn primary" onClick={onAdvanceShift}>
                进入下一夜班 →
              </button>
            )}
            {resolution.allowsAdvance && !hasNextShift && (
              <span className="slice-complete-tag">
                本班电传已归卷。接收机继续值守。
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
