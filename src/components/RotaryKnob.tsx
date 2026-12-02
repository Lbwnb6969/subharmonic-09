import React, { useCallback, useEffect, useRef } from 'react';
import { radioAudio } from '../audio/radioAudioEngine';

interface RotaryKnobProps {
  label: string;
  sublabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  fineStep?: number;
  wrap?: boolean;
  displayValue: string;
  unit?: string;
  accentColor?: string;
  disabled?: boolean;
  onChange: (next: number) => void;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  sublabel,
  value,
  min,
  max,
  step,
  fineStep,
  wrap = false,
  displayValue,
  unit = '',
  accentColor = '#ffb338',
  disabled = false,
  onChange,
}) => {
  const dragRef = useRef<{ startX: number; startY: number; startVal: number } | null>(null);

  const commitValue = useCallback(
    (raw: number) => {
      let next = raw;
      if (wrap) {
        const range = max - min;
        next = ((((raw - min) % range) + range) % range) + min;
      } else {
        next = Math.max(min, Math.min(max, raw));
      }
      if (Math.abs(next - value) > 1e-6) {
        radioAudio.playKnobTick();
        onChange(next);
      }
    },
    [max, min, onChange, value, wrap],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    radioAudio.ensureStarted();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, startVal: value };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || disabled) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = dragRef.current.startY - e.clientY;
    const deltaPx = dx + dy * 0.7;
    const sensitivity = e.shiftKey ? (fineStep ?? step) * 0.12 : step * 0.25;
    commitValue(dragRef.current.startVal + deltaPx * sensitivity);
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const wheelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dial = wheelRef.current;
    if (!dial) return;
    const handleWheel = (e: WheelEvent) => {
      if (disabled) return;
      e.preventDefault();
      radioAudio.ensureStarted();
      const dir = e.deltaY < 0 ? 1 : -1;
      const delta = e.shiftKey ? (fineStep ?? step) : step;
      commitValue(value + dir * delta);
    };
    dial.addEventListener('wheel', handleWheel, { passive: false });
    return () => dial.removeEventListener('wheel', handleWheel);
  }, [commitValue, disabled, fineStep, step, value]);

  const ratio = (value - min) / (max - min || 1);
  const angleDeg = wrap ? ratio * 360 : -135 + ratio * 270;

  return (
    <div className={`knob-unit ${disabled ? 'disabled' : ''}`}>
      <div className="knob-label-row">
        <span className="knob-title">{label}</span>
        <span className="knob-sub">{sublabel}</span>
      </div>

      <div
        className="knob-dial-shell"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        ref={wheelRef}
        onLostPointerCapture={handlePointerUp}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onKeyDown={(e) => {
          if (disabled) return;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            commitValue(value + (e.shiftKey ? (fineStep ?? step) : step));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            commitValue(value - (e.shiftKey ? (fineStep ?? step) : step));
          } else if (e.key === 'PageUp') {
            e.preventDefault();
            commitValue(value + step * 5);
          } else if (e.key === 'PageDown') {
            e.preventDefault();
            commitValue(value - step * 5);
          }
        }}
        title="拖拽或滚轮调节（按住 Shift 精细微调）"
      >
        <svg viewBox="0 0 100 100" className="knob-ticks-svg">
          {Array.from({ length: 13 }).map((_, i) => {
            const tickAngle = wrap
              ? (i / 12) * 360 - 90
              : -225 + (i / 12) * 270;
            const rad = (tickAngle * Math.PI) / 180;
            const x1 = 50 + 41 * Math.cos(rad);
            const y1 = 50 + 41 * Math.sin(rad);
            const x2 = 50 + 47 * Math.cos(rad);
            const y2 = 50 + 47 * Math.sin(rad);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 3 === 0 ? 'rgba(225, 210, 180, 0.55)' : 'rgba(180, 175, 160, 0.25)'}
                strokeWidth={i % 3 === 0 ? 1.6 : 1}
              />
            );
          })}
        </svg>

        <div
          className="knob-cap"
          style={{ transform: `rotate(${angleDeg}deg)` }}
        >
          <span
            className="knob-pointer"
            style={{ backgroundColor: disabled ? '#4c545a' : accentColor }}
          />
        </div>
      </div>

      <div className="knob-readout-row">
        <button
          type="button"
          className="micro-step-btn"
          disabled={disabled}
          onClick={() => commitValue(value - step)}
          aria-label={`减少 ${label}`}
        >
          −
        </button>
        <span className="knob-digital" style={{ color: disabled ? '#59636b' : accentColor }}>
          {displayValue}
          {unit && <small>{unit}</small>}
        </span>
        <button
          type="button"
          className="micro-step-btn"
          disabled={disabled}
          onClick={() => commitValue(value + step)}
          aria-label={`增加 ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
};
