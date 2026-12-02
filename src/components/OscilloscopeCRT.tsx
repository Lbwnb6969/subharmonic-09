import React, { useEffect, useRef } from 'react';
import type { SignalReception, TemporalBand } from '../engine/types';

interface OscilloscopeCRTProps {
  powered: boolean;
  reception: SignalReception | null;
  band: TemporalBand;
  frequencyKHz: number;
  driftEmf: number;
  breachActive: boolean;
  highGainOn: boolean;
}

export const OscilloscopeCRT: React.FC<OscilloscopeCRTProps> = ({
  powered,
  reception,
  band,
  frequencyKHz,
  driftEmf,
  breachActive,
  highGainOn,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    powered,
    reception,
    band,
    frequencyKHz,
    driftEmf,
    breachActive,
    highGainOn,
  });
  stateRef.current = {
    powered,
    reception,
    band,
    frequencyKHz,
    driftEmf,
    breachActive,
    highGainOn,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 520;
    const H = 228;
    canvas.width = W;
    canvas.height = H;

    let rafId = 0;

    const render = (now: number) => {
      const t = now * 0.001;
      const st = stateRef.current;

      // Phosphor persistence decay
      ctx.fillStyle = st.powered ? 'rgba(11, 14, 11, 0.34)' : 'rgba(9, 11, 10, 0.85)';
      ctx.fillRect(0, 0, W, H);

      // Graticule engraved grid
      ctx.strokeStyle = st.powered
        ? 'rgba(255, 179, 56, 0.11)'
        : 'rgba(120, 130, 120, 0.06)';
      ctx.lineWidth = 1;
      const cols = 10;
      const rows = 6;
      for (let i = 1; i < cols; i++) {
        const x = (i / cols) * W;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let j = 1; j < rows; j++) {
        const y = (j / rows) * H;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Center axis tick marks
      const midY = H * 0.46;
      ctx.strokeStyle = st.powered
        ? 'rgba(255, 185, 65, 0.24)'
        : 'rgba(120, 130, 120, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(W, midY);
      ctx.stroke();

      if (!st.powered) {
        ctx.fillStyle = 'rgba(180, 170, 145, 0.26)';
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.fillText('CRT STANDBY · 请闭合【MAIN 主电源】断路器', 112, midY + 4);
        rafId = requestAnimationFrame(render);
        return;
      }

      const clarity = st.reception?.clarity ?? 0;
      const profile = st.reception?.signal.waveformProfile ?? null;
      const isMimic = profile === 'MIMIC_DEAD_SINE' && clarity > 0.35;
      const isLocked = Boolean(st.reception?.isLocked);

      // Subtle EMF jitter
      const emfJitter = st.breachActive
        ? 4.5
        : st.driftEmf > 55
          ? ((st.driftEmf - 55) / 45) * 2.2
          : 0;

      // Breach geometric pupil distortion
      if (st.breachActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(242, 76, 68, 0.92)';
        ctx.shadowColor = '#f24c44';
        ctx.shadowBlur = 12;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2; a += 0.04) {
          const rx = 86 * Math.cos(a) + Math.sin(a * 5 + t * 8) * 4;
          const ry = 44 * Math.sin(a) * (0.7 + 0.3 * Math.sin(t * 4));
          const px = W / 2 + rx;
          const py = midY + ry;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(W / 2, midY, 16 + Math.sin(t * 14) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        // CH-A Main Phosphor Waveform
        ctx.save();
        const traceColor = isMimic
          ? '#ff5f52'
          : isLocked
            ? st.band === 'PAST'
              ? '#78d8ec'
              : st.band === 'PRE_ECHO'
                ? '#ff9d42'
                : '#ffcb57'
            : '#f0a63a';

        ctx.strokeStyle = traceColor;
        ctx.shadowColor = traceColor;
        ctx.shadowBlur = isLocked ? 10 : 6;
        ctx.lineWidth = isMimic ? 2.2 : 1.75;

        ctx.beginPath();
        const steps = 220;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * W;
          let yOff = 0;

          if (isMimic) {
            // Unnaturally perfect, sterile 142.0Hz dead sine with zero wind jitter!
            const deadSine = Math.sin(u * Math.PI * 18 - t * 9.5) * (36 * clarity + 8);
            const residualNoise = (1 - clarity) * (Math.random() - 0.5) * 18;
            yOff = deadSine + residualNoise;
          } else {
            const noiseAmp = (1 - clarity * 0.84) * (st.highGainOn ? 38 : 26);
            const rawNoise =
              (Math.sin(i * 19.7 + t * 52) * 0.5 + (Math.random() - 0.5) * 1.4) * noiseAmp;

            let sigWave = 0;
            if (profile === 'MORSE_BEACON') {
              const pulse = Math.sin(t * 7 + u * 6) > 0.25 ? 1 : 0.08;
              sigWave = Math.sin(u * Math.PI * 28 - t * 18) * 32 * pulse * clarity;
            } else if (profile === 'PHASE_REFERENCE') {
              sigWave = Math.sin(u * Math.PI * 12 - t * 6.5) * 26 * clarity;
            } else if (profile === 'TIME_ECHO') {
              // Shimmering dual-harmonic ghost wave
              sigWave =
                (Math.sin(u * Math.PI * 12 - t * 6.5) * 26 +
                  Math.sin(u * Math.PI * 12.6 + t * 5.2) * 16) *
                clarity;
            } else if (profile === 'ORGANIC_VOICE') {
              // Natural speech-like formant envelope + alpine wind flutter
              const envelope =
                0.35 +
                0.65 *
                  Math.abs(
                    Math.sin(u * 4.5 - t * 3.1) * Math.cos(u * 9.2 + t * 4.7),
                  );
              sigWave =
                (Math.sin(u * Math.PI * 22 - t * 12) * 24 +
                  Math.sin(u * Math.PI * 37 - t * 19) * 13) *
                envelope *
                clarity;
            }

            yOff = rawNoise + sigWave + (Math.random() - 0.5) * emfJitter * 4;
          }

          const y = midY + yOff;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // CH-B Lower Spectral Analyzer Bars (key forensic cue for Mimic 142Hz spike vs organic wind!)
      const specBaseY = H - 14;
      const bars = 36;
      const barW = (W - 28) / bars;
      for (let b = 0; b < bars; b++) {
        let h = 4;
        if (isMimic) {
          // Flat dead noise floor EXCEPT a single chilling razor spike at index 12 (142 Hz!)
          if (b === 12) {
            h = 34 + clarity * 16;
          } else if (b === 11 || b === 13) {
            h = 4 + (1 - clarity) * 6;
          } else {
            h = 2 + (1 - clarity) * 5 * Math.random();
          }
        } else {
          const centerDist = Math.abs(b - 18) / 18;
          const organicWind = (1 - centerDist * 0.5) * (7 + Math.random() * 14);
          const carrierBump =
            clarity * Math.exp(-Math.pow((b - 18) / 4.5, 2)) * (22 + Math.sin(t * 9 + b) * 6);
          h = Math.min(44, organicWind + carrierBump);
        }

        ctx.fillStyle = isMimic && b === 12
          ? 'rgba(255, 86, 76, 0.92)'
          : isLocked
            ? 'rgba(94, 218, 152, 0.62)'
            : 'rgba(255, 179, 56, 0.42)';
        ctx.fillRect(14 + b * barW, specBaseY - h, barW - 2, h);
      }

      // CRT HUD micro-stencils inside glass
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(255, 200, 110, 0.72)';
      ctx.fillText(
        `CH-A TIMEBASE · ${st.frequencyKHz.toFixed(1)} kHz`,
        12,
        16,
      );
      ctx.fillStyle = isMimic
        ? 'rgba(255, 92, 82, 0.95)'
        : isLocked
          ? 'rgba(96, 224, 152, 0.92)'
          : 'rgba(255, 195, 95, 0.65)';
      ctx.fillText(
        isMimic
          ? '⚠ 142.0 Hz PURE DEAD-SINE · 零风噪'
          : st.reception?.gainCapped
            ? '信号极微弱 · 需开启 [HI-GAIN 高增益]'
            : isLocked
              ? '● CARRIER LOCKED 载波锁定'
              : '○ SCANNING 搜寻载波中',
        W - 238,
        16,
      );

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="crt-housing">
      <div className="crt-screen-bezel">
        <canvas ref={canvasRef} className="crt-canvas" />
        <div className="crt-scanlines" />
        <div className="crt-glass-sheen" />
      </div>
    </div>
  );
};
