import React from 'react';
import { getBandLabel, maskTranscriptByClarity } from '../engine/signalPhysics';
import { formatLiveMonitorText, getEncodingBadge } from '../engine/tapeDecoder';
import type { SignalReception, TemporalBand } from '../engine/types';

interface DecoderTeletypeProps {
  powered: boolean;
  band: TemporalBand;
  frequencyKHz: number;
  reception: SignalReception | null;
}

export const DecoderTeletype: React.FC<DecoderTeletypeProps> = ({
  powered,
  band,
  frequencyKHz,
  reception,
}) => {
  const bandInfo = getBandLabel(band);

  if (!powered) {
    return (
      <div className="teletype-strip off">
        <div className="teletype-head">
          <span>TELETYPE DECODER · 热敏电传显影</span>
          <span>OFFLINE</span>
        </div>
        <p className="teletype-body muted">
          设备断电。闭合右侧配电盘【MAIN 主电源】后开始监听 88.0–108.0 kHz 漂移层频谱。
        </p>
      </div>
    );
  }

  const sig = reception?.signal ?? null;
  const clarity = reception?.clarity ?? 0;
  const isLocked = Boolean(reception?.isLocked);
  const gainCapped = Boolean(reception?.gainCapped);

  let displayBody = '░░▒▓—— [当前频点无有效载波 · 慢旋主频寻找外差哨音] ——▓▒░░';
  let encodingInfo: ReturnType<typeof getEncodingBadge> | null = null;

  if (sig && clarity > 0.14) {
    encodingInfo = getEncodingBadge(sig.encoding);
    const liveFormatted = formatLiveMonitorText(sig.rawTranscript, sig.encoding);
    displayBody = maskTranscriptByClarity(liveFormatted, clarity, Math.round(frequencyKHz * 10));
  }

  const isMimic = sig?.waveformProfile === 'MIMIC_DEAD_SINE' && clarity > 0.45;

  return (
    <div
      className={`teletype-strip ${isLocked ? 'locked' : ''} ${sig?.isRewritten ? 'rewritten' : ''} ${isMimic ? 'mimic-alert' : ''}`}
    >
      <div className="teletype-head">
        <span className={`band-pill band-${band.toLowerCase()}`}>
          {bandInfo.zh} · {bandInfo.range}
        </span>
        <span className="teletype-callsign">
          {sig && clarity > 0.3 ? (
            <>
              {sig.callsign}
              {sig.isRewritten && (
                <em className="rewritten-badge">★ {sig.rewrittenTag ?? '未来已改写'}</em>
              )}
            </>
          ) : (
            'NO CARRIER'
          )}
        </span>
      </div>

      {sig && clarity > 0.32 && (
        <div className="teletype-meta-line">
          <span>{sig.timestampLabel}</span>
          <span>清晰度 {Math.round(clarity * 100)}%</span>
        </div>
      )}

      {gainCapped && (
        <div className="teletype-gain-banner">
          ⚡ 侦测到极微弱深层载波！常规增益无法拉出底噪——请先腾出配电额度并开启【HI-GAIN 高增益放大】。
        </div>
      )}

      <p className="teletype-body">{displayBody}</p>

      {sig && isLocked && (
        <div className="teletype-foot">
          <span className="acoustic-note">{sig.acousticSignatureNote}</span>
          {encodingInfo?.isDistorted && (
            <span className="distort-hint">▸ {encodingInfo.instruction}</span>
          )}
        </div>
      )}
    </div>
  );
};
