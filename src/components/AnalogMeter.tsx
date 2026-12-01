import React from 'react';

interface AnalogMeterProps {
  label: string;
  value: number;
  min: number;
  max: number;
  displayText: string;
  dangerAbove?: number;
  dangerBelow?: number;
  powered: boolean;
}

export const AnalogMeter: React.FC<AnalogMeterProps> = ({
  label,
  value,
  min,
  max,
  displayText,
  dangerAbove,
  dangerBelow,
  powered,
}) => {
  const clamped = Math.max(min, Math.min(max, value));
  const ratio = (clamped - min) / (max - min || 1);
  const angle = -52 + ratio * 104;

  const isDanger =
    powered &&
    ((dangerAbove !== undefined && value >= dangerAbove) ||
      (dangerBelow !== undefined && value <= dangerBelow));

  return (
    <div className={`analog-meter ${powered ? 'lit' : 'off'} ${isDanger ? 'danger' : ''}`}>
      <div className="meter-face">
        <svg viewBox="0 0 120 68" className="meter-svg">
          {/* Scale arc */}
          <path
            d="M 16 56 A 48 48 0 0 1 104 56"
            fill="none"
            stroke="rgba(45, 36, 22, 0.5)"
            strokeWidth="2.2"
          />
          {/* Red danger arc */}
          <path
            d={
              dangerBelow !== undefined
                ? 'M 16 56 A 48 48 0 0 1 40 24'
                : 'M 80 24 A 48 48 0 0 1 104 56'
            }
            fill="none"
            stroke="rgba(215, 58, 48, 0.78)"
            strokeWidth="3.2"
          />
          {/* Tick lines */}
          {Array.from({ length: 9 }).map((_, idx) => {
            const a = ((-142 + idx * 13) * Math.PI) / 180;
            const x1 = 60 + 42 * Math.cos(a);
            const y1 = 64 + 42 * Math.sin(a);
            const x2 = 60 + 49 * Math.cos(a);
            const y2 = 64 + 49 * Math.sin(a);
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(35, 28, 18, 0.72)"
                strokeWidth={idx % 2 === 0 ? 1.5 : 0.9}
              />
            );
          })}
          {/* Moving coil needle */}
          <g
            transform={`rotate(${powered ? angle : -56} 60 64)`}
            className="meter-needle-group"
          >
            <line
              x1="60"
              y1="64"
              x2="60"
              y2="16"
              stroke={isDanger ? '#d9352b' : '#1c1814'}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
          <circle cx="60" cy="64" r="5" fill="#2c2925" />
          <circle cx="60" cy="64" r="2.2" fill="#8b7a5e" />
        </svg>
        <span className="meter-label">{label}</span>
      </div>
      <div className="meter-readout">{powered ? displayText : '---'}</div>
    </div>
  );
};
