import React, { useEffect, useRef } from 'react';
import type { WindowFlare } from '../engine/types';

interface AlpineViewportProps {
  frostLevel: number;
  driftEmf: number;
  deskLampOn: boolean;
  mainPowerOn: boolean;
  ambientTempC: number;
  cabinTempC: number;
  flares: WindowFlare[];
  lastTransmitAt: number;
  breachActive: boolean;
  shiftIndex: number;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  layer: number;
}

export const AlpineViewport: React.FC<AlpineViewportProps> = ({
  frostLevel,
  driftEmf,
  deskLampOn,
  mainPowerOn,
  ambientTempC,
  cabinTempC,
  flares,
  lastTransmitAt,
  breachActive,
  shiftIndex,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({
    frostLevel,
    driftEmf,
    deskLampOn,
    mainPowerOn,
    flares,
    lastTransmitAt,
    breachActive,
    shiftIndex,
  });
  propsRef.current = {
    frostLevel,
    driftEmf,
    deskLampOn,
    mainPowerOn,
    flares,
    lastTransmitAt,
    breachActive,
    shiftIndex,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 420;
    const H = 220;
    canvas.width = W;
    canvas.height = H;

    // Initialize snow particles across 3 parallax layers
    const flakes: Snowflake[] = Array.from({ length: 110 }, () => {
      const layer = Math.floor(Math.random() * 3);
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.7 + layer * 0.75 + Math.random() * 0.5,
        vx: -18 - layer * 24 - Math.random() * 14,
        vy: 14 + layer * 20 + Math.random() * 10,
        alpha: 0.25 + layer * 0.24,
        layer,
      };
    });

    let rafId = 0;
    let lastTime = performance.now();

    const drawFrostCorner = (
      cx: number,
      cy: number,
      dirX: number,
      dirY: number,
      strength: number,
    ) => {
      if (strength <= 0.03) return;
      const reach = 18 + strength * 95;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, reach);
      grad.addColorStop(0, `rgba(202, 234, 248, ${0.42 * strength})`);
      grad.addColorStop(0.45, `rgba(148, 200, 224, ${0.22 * strength})`);
      grad.addColorStop(1, 'rgba(130, 185, 210, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, reach, 0, Math.PI * 2);
      ctx.fill();

      // Delicate crystalline fern needles
      ctx.strokeStyle = `rgba(218, 244, 255, ${0.42 * strength})`;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 5) * (Math.PI / 2);
        const len = reach * (0.45 + (i % 3) * 0.2);
        const ex = cx + Math.cos(angle) * len * dirX;
        const ey = cy + Math.sin(angle) * len * dirY;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Side barbs
        const mx = (cx + ex) * 0.58;
        const my = (cy + ey) * 0.58;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + dirX * 7, my - dirY * 4);
        ctx.moveTo(mx, my);
        ctx.lineTo(mx - dirX * 4, my + dirY * 7);
        ctx.stroke();
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;
      const st = propsRef.current;

      // 1. Night Alpine sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (st.breachActive) {
        sky.addColorStop(0, '#1e080c');
        sky.addColorStop(0.6, '#341118');
        sky.addColorStop(1, '#120a0d');
      } else {
        sky.addColorStop(0, '#071019');
        sky.addColorStop(0.55, '#0f2030');
        sky.addColorStop(1, '#182b3a');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // 2. Subtle Ionospheric "Drift" aurora ribbons scaling with EMF
      const auroraAlpha = Math.min(0.45, 0.06 + (st.driftEmf / 100) * 0.34);
      ctx.save();
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        const baseY = 34 + band * 18;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= W; x += 20) {
          const wave =
            Math.sin(x * 0.015 + t * (0.45 + band * 0.2) + band) * (8 + st.driftEmf * 0.08);
          ctx.lineTo(x, baseY + wave);
        }
        ctx.strokeStyle = st.breachActive
          ? `rgba(235, 72, 68, ${auroraAlpha})`
          : band === 1
            ? `rgba(110, 197, 216, ${auroraAlpha * 0.85})`
            : `rgba(255, 179, 56, ${auroraAlpha * 0.45})`;
        ctx.lineWidth = 10 - band * 2;
        ctx.filter = 'blur(6px)';
        ctx.stroke();
      }
      ctx.restore();

      // 3. Distant Alpine peaks (far ridge)
      ctx.fillStyle = '#0c1824';
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, 138);
      ctx.lineTo(54, 96);
      ctx.lineTo(106, 124);
      ctx.lineTo(175, 74);
      ctx.lineTo(240, 118);
      ctx.lineTo(308, 86);
      ctx.lineTo(366, 112);
      ctx.lineTo(W, 92);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Snow ridge highlight line
      ctx.strokeStyle = 'rgba(170, 210, 232, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(54, 96);
      ctx.lineTo(106, 124);
      ctx.lineTo(175, 74);
      ctx.lineTo(240, 118);
      ctx.lineTo(308, 86);
      ctx.stroke();

      // 4. Midground pine valley ridge
      ctx.fillStyle = '#070f16';
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, 162);
      ctx.lineTo(70, 146);
      ctx.lineTo(145, 168);
      ctx.lineTo(228, 150);
      ctx.lineTo(318, 166);
      ctx.lineTo(W, 144);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Distant valley tiny cabin/refuge light pinpricks
      const valleyLights = [
        { x: 96, y: 158, c: 'rgba(255, 185, 90, 0.35)' },
        { x: 286, y: 156, c: 'rgba(130, 200, 225, 0.25)' },
      ];
      for (const l of valleyLights) {
        const flicker = 0.65 + 0.35 * Math.sin(t * 3.1 + l.x);
        ctx.fillStyle = l.c;
        ctx.globalAlpha = flicker;
        ctx.fillRect(l.x, l.y, 2, 2);
      }
      ctx.globalAlpha = 1;

      // 5. Distant Causal Signal Flares triggered by Relay TX!
      for (const flare of st.flares) {
        const fx = flare.xNorm * W;
        const fy = flare.yNorm * H + Math.sin(t * 2.2) * 3;
        const colorRgb =
          flare.color === 'green'
            ? '92, 236, 152'
            : flare.color === 'amber'
              ? '255, 185, 65'
              : '242, 82, 72';

        const halo = ctx.createRadialGradient(fx, fy, 1, fx, fy, 34);
        halo.addColorStop(0, `rgba(${colorRgb}, 0.92)`);
        halo.addColorStop(0.3, `rgba(${colorRgb}, 0.36)`);
        halo.addColorStop(1, `rgba(${colorRgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(fx, fy, 34, 0, Math.PI * 2);
        ctx.fill();

        // Smoke trail
        ctx.strokeStyle = `rgba(${colorRgb}, 0.32)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx - 4, fy + 26);
        ctx.stroke();

        // Label tag
        ctx.fillStyle = `rgba(${colorRgb}, 0.88)`;
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillText(flare.label, fx - 22, fy - 12);
      }

      // 6. Station 09 Outer Radio Mast silhouette (right foreground)
      const mastX = 356;
      const mastTop = 44;
      ctx.strokeStyle = '#18242e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mastX - 9, H);
      ctx.lineTo(mastX, mastTop);
      ctx.lineTo(mastX + 9, H);
      ctx.stroke();

      // Lattice crossbars & guy wires
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(130, 165, 188, 0.22)';
      for (let y = mastTop + 16; y < H; y += 18) {
        const half = ((y - mastTop) / (H - mastTop)) * 9;
        ctx.beginPath();
        ctx.moveTo(mastX - half, y);
        ctx.lineTo(mastX + half, y + 9);
        ctx.moveTo(mastX + half, y);
        ctx.lineTo(mastX - half, y + 9);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(mastX, mastTop + 12);
      ctx.lineTo(mastX - 65, H);
      ctx.moveTo(mastX, mastTop + 12);
      ctx.lineTo(W + 10, H - 30);
      ctx.stroke();

      // Mast aviation beacon (blinks crimson normally, surges bright amber during TX!)
      const txActive = st.lastTransmitAt > 0 && now - st.lastTransmitAt < 1800;
      const blinkOn = txActive ? Math.sin(t * 28) > -0.2 : Math.sin(t * 2.4) > 0.35;
      if (blinkOn) {
        const bColor = txActive ? '255, 190, 75' : '236, 76, 66';
        const glow = ctx.createRadialGradient(mastX, mastTop, 1, mastX, mastTop, txActive ? 28 : 16);
        glow.addColorStop(0, `rgba(${bColor}, 0.95)`);
        glow.addColorStop(0.4, `rgba(${bColor}, 0.35)`);
        glow.addColorStop(1, `rgba(${bColor}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mastX, mastTop, txActive ? 28 : 16, 0, Math.PI * 2);
        ctx.fill();
      }

      if (st.shiftIndex === 2) {
        const glow = ctx.createRadialGradient(W * .22, H * .62, 0, W * .22, H * .62, W * .10);
        glow.addColorStop(0, 'rgba(118,200,216,' + (.12 + .10 * Math.cos(t * 2)) + ')');
        glow.addColorStop(1, 'rgba(118,200,216,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);
      }
      // 7. Parallax blowing snowstorm
      const stormMult = st.shiftIndex > 0 ? 1.55 : 1.0;
      ctx.fillStyle = '#dcecf7';
      for (const f of flakes) {
        f.x += f.vx * stormMult * dt;
        f.y += f.vy * stormMult * dt;
        if (f.x < -5) f.x = W + 5;
        if (f.y > H + 5) {
          f.y = -4;
          f.x = Math.random() * W;
        }
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Procedural Frost Crystals creeping from all 4 glass corners!
      const frost = st.frostLevel;
      drawFrostCorner(0, 0, 1, 1, frost);
      drawFrostCorner(W, 0, -1, 1, frost);
      drawFrostCorner(0, H, 1, -1, frost);
      drawFrostCorner(W, H, -1, -1, frost);

      // 9. Subtle interior warm desk lamp glass reflection (vanishes when lamp OFF!)
      if (st.mainPowerOn && st.deskLampOn) {
        const refl = ctx.createLinearGradient(0, H, W * 0.5, 0);
        refl.addColorStop(0, 'rgba(255, 180, 72, 0.14)');
        refl.addColorStop(0.45, 'rgba(255, 180, 72, 0.03)');
        refl.addColorStop(1, 'rgba(255, 180, 72, 0)');
        ctx.fillStyle = refl;
        ctx.fillRect(0, 0, W, H);
      }

      // Heavy steel window mullion crossbars
      ctx.strokeStyle = 'rgba(11, 16, 20, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W * 0.5, 0);
      ctx.lineTo(W * 0.5, H);
      ctx.stroke();

      // Recessed inner frame vignette
      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.68);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(4,8,12,0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="instrument-panel viewport-panel">
      <div className="panel-header">
        <span className="panel-code">VIEWPORT · {shiftIndex === 2 ? '西南冰湖反光镜' : '北向观测窗'}</span>
        <span className="panel-meta">
          室外 {ambientTempC}°C · 舱内 {cabinTempC.toFixed(1)}°C
          {frostLevel > 0.45 && <strong className="frost-alert"> · 结霜</strong>}
        </span>
      </div>
      <div className="viewport-bezel">
        <canvas ref={canvasRef} className="viewport-canvas" />
        <div className="viewport-caption">
          <span>冷杉谷 · 海拔 2,840M</span>
          <span>{breachActive ? '⚠ 外闸气密失效' : deskLampOn ? '台灯开启' : '暗室模式（仅 CRT 微光）'}</span>
        </div>
      </div>
    </div>
  );
};
