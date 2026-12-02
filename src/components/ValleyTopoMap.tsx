import React, { useState } from 'react';
import {
  landmarkToXY,
  VALLEY_LANDMARKS,
  type ValleyLandmark,
} from '../content/valleyMap';

interface ValleyTopoMapProps {
  azimuthDeg: number;
  powered: boolean;
  lakePulse: boolean;
  pinnedSectors: string[];
  onTogglePin: (sectorId: string) => void;
  onQuickAimAzimuth?: (deg: number) => void;
}

export const ValleyTopoMap: React.FC<ValleyTopoMapProps> = ({
  azimuthDeg,
  powered,
  lakePulse,
  pinnedSectors,
  onTogglePin,
}) => {
  const [hovered, setHovered] = useState<ValleyLandmark | null>(null);

  // Build directional radar beam wedge (azimuthDeg ± 16 deg)
  const rad1 = ((azimuthDeg - 16) * Math.PI) / 180;
  const rad2 = ((azimuthDeg + 16) * Math.PI) / 180;
  const radCenter = (azimuthDeg * Math.PI) / 180;
  const rBeam = 46;
  const x1 = 50 + rBeam * Math.sin(rad1);
  const y1 = 50 - rBeam * Math.cos(rad1);
  const x2 = 50 + rBeam * Math.sin(rad2);
  const y2 = 50 - rBeam * Math.cos(rad2);
  const xc = 50 + rBeam * Math.sin(radCenter);
  const yc = 50 - rBeam * Math.cos(radCenter);

  return (
    <div className="instrument-panel topo-panel">
      <div className="panel-header">
        <span className="panel-code">CHART · 冷杉谷地形与天线波束</span>
        <span className="panel-meta">
          AZIMUTH {String(azimuthDeg).padStart(3, '0')}°
        </span>
      </div>

      <div className="topo-map-frame">
        <svg viewBox="0 0 100 100" className="topo-svg" aria-label="冷杉谷等高线地形图">
          <defs>
            <radialGradient id="beamGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255, 186, 66, 0.36)" />
              <stop offset="100%" stopColor="rgba(255, 186, 66, 0.03)" />
            </radialGradient>
          </defs>

          {/* Grid lines A-D / 1-4 */}
          {[25, 50, 75].map((pos) => (
            <g key={pos}>
              <line x1={pos} y1={4} x2={pos} y2={96} className="topo-grid-line" />
              <line x1={4} y1={pos} x2={96} y2={pos} className="topo-grid-line" />
            </g>
          ))}

          {/* Topographic contour rings */}
          <ellipse cx="50" cy="50" rx="41" ry="38" className="topo-contour" />
          <ellipse cx="50" cy="50" rx="30" ry="27" className="topo-contour" />
          <ellipse cx="48" cy="52" rx="18" ry="15" className="topo-contour" />
          {/* Lake Kaltenthal ice basin contour in SW */}
          <path
            d="M 18 76 Q 28 67 40 76 Q 36 88 22 86 Z"
            className="topo-lake"
          />
          {lakePulse && <circle cx="29.4" cy="78.3" r="4" fill="none" stroke="#77bacc" strokeWidth=".55">
            <animate attributeName="r" values="3;8" dur="3.14s" repeatCount="indefinite" />
            <animate attributeName="opacity" values=".8;0" dur="3.14s" repeatCount="indefinite" />
          </circle>}
          {/* River canyon cutting from NE to SW */}
          <path
            d="M 86 18 Q 72 34 76 58 Q 60 72 34 79"
            className="topo-river"
          />

          {/* Compass cardinal labels */}
          <text x="50" y="7.5" textAnchor="middle" className="topo-cardinal">N 000°</text>
          <text x="93" y="51.5" textAnchor="middle" className="topo-cardinal">E 090°</text>
          <text x="50" y="96.5" textAnchor="middle" className="topo-cardinal">S 180°</text>
          <text x="7.5" y="51.5" textAnchor="middle" className="topo-cardinal">W 270°</text>

          {/* Live Directional Antenna Dish Beam */}
          {powered && (
            <g>
              <path
                d={`M 50 50 L ${x1} ${y1} A ${rBeam} ${rBeam} 0 0 1 ${x2} ${y2} Z`}
                fill="url(#beamGrad)"
                className="topo-beam-wedge"
              />
              <line x1="50" y1="50" x2={xc} y2={yc} className="topo-beam-axis" />
            </g>
          )}

          {/* Landmarks at exact geometric bearings */}
          {VALLEY_LANDMARKS.map((lm) => {
            const { x, y } = landmarkToXY(lm.azimuthDeg, lm.radiusPct);
            const isPinned = pinnedSectors.includes(lm.sectorId);
            return (
              <g
                key={lm.id}
                className="topo-landmark"
                onMouseEnter={() => setHovered(lm)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onTogglePin(lm.sectorId)}
              >
                <circle cx={x} cy={y} r="5.5" fill="transparent" />
                <polygon
                  points={`${x},${y - 2.6} ${x - 2.3},${y + 2} ${x + 2.3},${y + 2}`}
                  className={isPinned ? 'topo-marker pinned' : 'topo-marker'}
                />
                {isPinned && (
                  <circle cx={x} cy={y} r="4.4" className="topo-pin-ring" />
                )}
                <text
                  x={x}
                  y={y > 82 ? y - 4.2 : y + 6.1}
                  textAnchor="middle"
                  className="topo-label"
                >
                  {lm.sectorId} · {String(lm.azimuthDeg).padStart(3, '0')}°
                </text>
              </g>
            );
          })}

          {/* Center Station 09 */}
          <circle cx="50" cy="50" r="3.2" className="topo-station-dot" />
          <circle cx="50" cy="50" r="6" className="topo-station-ring" />
          <text x="50" y="42.5" textAnchor="middle" className="topo-station-label">
            ST-09
          </text>
        </svg>

        <div className="topo-footer">
          {hovered ? (
            <span>
              <strong>{hovered.nameZh}</strong> ({hovered.sectorId} · 方位{' '}
              {String(hovered.azimuthDeg).padStart(3, '0')}° · {hovered.elevationM}m) —{' '}
              {hovered.note}
            </span>
          ) : (
            <span>悬停地标读取方位角；点击地标插拔黄铜标记图钉。</span>
          )}
        </div>
      </div>
    </div>
  );
};
