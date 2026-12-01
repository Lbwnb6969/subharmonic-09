import React from 'react';
import { radioAudio } from '../audio/radioAudioEngine';
import { MAX_POWER_WATTS, POWER_LOAD } from '../engine/stationSimulation';
import type { BreakerState } from '../engine/types';

interface BreakerPanelProps {
  breakers: BreakerState;
  powerWatts: number;
  warning: string | null;
  onToggle: (key: keyof BreakerState) => void;
}

const BREAKER_META: Array<{
  key: keyof BreakerState;
  code: string;
  label: string;
  watts: number;
  accent?: 'amber' | 'red' | 'green';
}> = [
  { key: 'mainPower', code: 'MAIN', label: '主电源', watts: POWER_LOAD.mainReceiver, accent: 'green' },
  { key: 'deskLamp', code: 'LAMP', label: '钨丝台灯', watts: POWER_LOAD.deskLamp, accent: 'amber' },
  { key: 'cabinHeater', code: 'HEAT', label: '电暖器', watts: POWER_LOAD.cabinHeater, accent: 'amber' },
  { key: 'highGainAmp', code: 'HI-GAIN', label: '高增益放大', watts: POWER_LOAD.highGainAmp, accent: 'red' },
];

export const BreakerPanel: React.FC<BreakerPanelProps> = ({
  breakers,
  powerWatts,
  warning,
  onToggle,
}) => {
  const loadPct = Math.min(100, (powerWatts / MAX_POWER_WATTS) * 100);

  return (
    <div className="instrument-panel breaker-panel">
      <div className="panel-header">
        <span className="panel-code">POWER · 100W 柴油配电盘</span>
        <span className={`panel-meta ${powerWatts >= 95 ? 'high-load' : ''}`}>
          {powerWatts}W / {MAX_POWER_WATTS}W
        </span>
      </div>

      <div className="power-bar-track">
        <div
          className={`power-bar-fill ${loadPct >= 95 ? 'crit' : loadPct >= 75 ? 'warn' : ''}`}
          style={{ width: `${loadPct}%` }}
        />
      </div>

      <div className="breaker-grid">
        {BREAKER_META.map((item) => {
          const isOn = breakers[item.key];
          const disabled = item.key !== 'mainPower' && !breakers.mainPower;
          const wouldOverload =
            !isOn &&
            item.key !== 'mainPower' &&
            breakers.mainPower &&
            powerWatts + item.watts > MAX_POWER_WATTS;

          return (
            <button
              key={item.key}
              type="button"
              disabled={disabled}
              className={`breaker-switch ${isOn ? 'on' : 'off'} ${item.accent ?? ''} ${wouldOverload ? 'overload-hint' : ''}`}
              onClick={() => {
                radioAudio.playBreakerClick(!isOn, wouldOverload);
                onToggle(item.key);
              }}
            >
              <span className={`breaker-led ${isOn ? 'lit' : ''}`} />
              <span className="breaker-lever">
                <span className="breaker-lever-knob" />
              </span>
              <span className="breaker-code">{item.code}</span>
              <span className="breaker-label">{item.label}</span>
              <span className="breaker-watts">{item.watts}W</span>
            </button>
          );
        })}
      </div>

      {warning && <div className="breaker-warning">⚠ {warning}</div>}
    </div>
  );
};
