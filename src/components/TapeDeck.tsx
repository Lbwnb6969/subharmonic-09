import React from 'react';
import { radioAudio } from '../audio/radioAudioEngine';
import { formatTapePlaybackText, getEncodingBadge } from '../engine/tapeDecoder';
import type { RecordedTape, TapePlaybackMode } from '../engine/types';

interface TapeDeckProps {
  powered: boolean;
  canRecord: boolean;
  tapes: RecordedTape[];
  activeTapeId: string | null;
  tapeMode: TapePlaybackMode;
  tapePosition: number;
  onRecord: () => void;
  onSelectTape: (id: string) => void;
  onSetMode: (mode: TapePlaybackMode) => void;
}

export const TapeDeck: React.FC<TapeDeckProps> = ({
  powered,
  canRecord,
  tapes,
  activeTapeId,
  tapeMode,
  tapePosition,
  onRecord,
  onSelectTape,
  onSetMode,
}) => {
  const activeTape = tapes.find((t) => t.id === activeTapeId) ?? null;
  const playback = activeTape
    ? formatTapePlaybackText(activeTape.rawTranscript, activeTape.encoding, tapeMode)
    : null;

  const earlier = activeTape?.isRewrittenAtCapture
    ? tapes.find(t => t.signalId === activeTape.signalId && !t.isRewrittenAtCapture)
    : undefined;

  const isSpinning = powered && Boolean(activeTape) && tapeMode !== 'STOPPED';
  const reelAngle = tapePosition * 1440;

  return (
    <div className="instrument-panel tape-panel">
      <div className="panel-header">
        <span className="panel-code">NAGRA-IV · 开盘磁带取证机</span>
        <span className="panel-meta">
          {activeTape ? `${activeTape.id} · ${tapeMode}` : `已录 ${tapes.length} 卷`}
        </span>
      </div>

      {/* Dual Metallic Tape Reels */}
      <div className="tape-transport-deck">
        <div className="tape-reels-window">
          <div className={`tape-reel ${isSpinning ? 'spinning' : ''}`}>
            <svg
              viewBox="0 0 64 64"
              className="reel-svg"
              style={{ transform: `rotate(${reelAngle}deg)` }}
            >
              <circle cx="32" cy="32" r="28" className="reel-rim" />
              <circle cx="32" cy="32" r="22" className="reel-tape-pack" />
              {[0, 120, 240].map((deg) => (
                <path
                  key={deg}
                  d="M 32 32 L 26 10 A 22 22 0 0 1 38 10 Z"
                  transform={`rotate(${deg} 32 32)`}
                  className="reel-cutout"
                />
              ))}
              <circle cx="32" cy="32" r="7" className="reel-hub" />
            </svg>
          </div>

          <div className="tape-head-bridge">
            <div className={`tape-rec-lamp ${canRecord && powered ? 'ready' : ''}`}>
              {canRecord && powered ? 'LOCK READY' : 'NO LOCK'}
            </div>
            <div className="tape-magnetic-ribbon" />
            <div className="tape-counter">
              {String(Math.floor(tapePosition * 999)).padStart(3, '0')}
            </div>
          </div>

          <div className={`tape-reel ${isSpinning ? 'spinning' : ''}`}>
            <svg
              viewBox="0 0 64 64"
              className="reel-svg"
              style={{ transform: `rotate(${reelAngle}deg)` }}
            >
              <circle cx="32" cy="32" r="28" className="reel-rim" />
              <circle cx="32" cy="32" r="18" className="reel-tape-pack" />
              {[0, 120, 240].map((deg) => (
                <path
                  key={deg}
                  d="M 32 32 L 26 10 A 22 22 0 0 1 38 10 Z"
                  transform={`rotate(${deg} 32 32)`}
                  className="reel-cutout"
                />
              ))}
              <circle cx="32" cy="32" r="7" className="reel-hub" />
            </svg>
          </div>
        </div>

        {/* Mechanical Transport Keys */}
        <div className="tape-controls-row">
          <button
            type="button"
            className={`tape-btn rec-btn ${canRecord && powered ? 'pulse' : ''}`}
            disabled={!powered || !canRecord}
            onClick={() => {
              radioAudio.playTapeClunk('REC');
              onRecord();
            }}
            title="锁定清晰信号后按下，录制到开盘磁带"
          >
            ● REC 录带
          </button>

          <button
            type="button"
            className={`tape-btn ${tapeMode === 'NORMAL_1X' ? 'active' : ''}`}
            disabled={!powered || !activeTape}
            onClick={() => {
              radioAudio.playTapeClunk('NORMAL_1X');
              onSetMode('NORMAL_1X');
            }}
          >
            ▶ 1x
          </button>

          <button
            type="button"
            className={`tape-btn ${tapeMode === 'HALF_05X' ? 'active' : ''}`}
            disabled={!powered || !activeTape}
            onClick={() => {
              radioAudio.playTapeClunk('HALF_05X');
              onSetMode('HALF_05X');
            }}
            title="针对 2x 时间压缩信号进行半速破译"
          >
            ▸ 0.5x半速
          </button>

          <button
            type="button"
            className={`tape-btn ${tapeMode === 'REVERSE' ? 'active' : ''}`}
            disabled={!powered || !activeTape}
            onClick={() => {
              radioAudio.playTapeClunk('REVERSE');
              onSetMode('REVERSE');
            }}
            title="针对相位倒置信号进行倒放还原"
          >
            ◂ REV倒放
          </button>

          <button
            type="button"
            className="tape-btn"
            disabled={!powered || !activeTape}
            onClick={() => {
              radioAudio.playTapeClunk('STOPPED');
              onSetMode('STOPPED');
            }}
          >
            ■
          </button>
        </div>
      </div>

      {/* Tape Cartridge Rack */}
      {tapes.length > 0 ? (
        <div className="tape-cartridge-list">
          {tapes.map((tape) => {
            const badge = getEncodingBadge(tape.encoding);
            const selected = tape.id === activeTapeId;
            return (
              <button
                key={tape.id}
                type="button"
                className={`tape-cartridge ${selected ? 'selected' : ''} ${tape.decoded ? 'decoded' : 'raw'}`}
                onClick={() => {
                  radioAudio.playTapeClunk('NORMAL_1X');
                  onSelectTape(tape.id);
                }}
              >
                <span className="cart-title">{tape.label}</span>
                <span className="cart-tag">
                  {tape.decoded ? '✓ 已破译' : badge.label}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="tape-empty-hint">
          尚未录入磁带。锁定任意失真或关键信号后点击【● REC 录带】，再用【0.5x】或【REV】物理破译。
        </div>
      )}

      {earlier?.decoded && <details className="carbon-copy">
        <summary>并排校听 · 原带抄本 {earlier.id}</summary>
        <p>{earlier.rawTranscript}</p>
      </details>}
      {/* Decoded Tape Transcript Output */}
      {activeTape && playback && (
        <div className={`tape-readout ${playback.decoded ? 'decoded' : 'garbled'}`}>
          <div className="tape-readout-head">
            <span>{activeTape.timestampLabel}</span>
            <span className="tape-status-pill">{playback.statusBanner}</span>
          </div>
          <p className="tape-readout-body">{playback.text}</p>
          <div className="tape-readout-sig">{activeTape.acousticSignatureNote}</div>
        </div>
      )}
    </div>
  );
};
