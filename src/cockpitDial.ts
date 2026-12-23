/**
 * Live pixel-art analog tank turret inclinometer / amber radar gauge
 * inspired by HighFleet & heavy armored tank cockpits.
 */
export function drawCockpitDial(
  canvas: HTMLCanvasElement,
  angleDeg: number,
  powerPct: number,
  wind: number,
  canFire: boolean
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2 + 4;
  const outerR = Math.min(w, h) / 2 - 3;

  ctx.clearRect(0, 0, w, h);

  // 1. Heavy steel outer bezel
  ctx.fillStyle = '#141716';
  ctx.beginPath();
  ctx.arc(cx, cy - 4, outerR + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#5c635f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, outerR, 0, Math.PI * 2);
  ctx.stroke();

  // 4 bezel rivets
  const rivetR = outerR;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.fillStyle = '#9ca39e';
    ctx.fillRect(
      Math.round(cx + Math.cos(a) * rivetR) - 1,
      Math.round(cy - 4 + Math.sin(a) * rivetR) - 1,
      2,
      2
    );
  }

  // 2. Warm amber phosphor CRT glass interior (HighFleet scope look)
  const scopeR = outerR - 4;
  const grad = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy - 4, scopeR);
  grad.addColorStop(0, '#4c2808');
  grad.addColorStop(0.65, '#261405');
  grad.addColorStop(1, '#120a03');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, scopeR, 0, Math.PI * 2);
  ctx.fill();

  // Clip inside CRT glass
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy - 4, scopeR - 1, 0, Math.PI * 2);
  ctx.clip();

  // Crosshair & range rings
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.24)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, scopeR * 0.45, Math.PI, 0);
  ctx.arc(cx, cy + 4, scopeR * 0.82, Math.PI, 0);
  ctx.moveTo(cx - scopeR, cy + 4);
  ctx.lineTo(cx + scopeR, cy + 4);
  ctx.moveTo(cx, cy + 4 - scopeR);
  ctx.lineTo(cx, cy + 4);
  ctx.stroke();

  // Protractor tick marks every 15 degrees
  for (let deg = 0; deg <= 180; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 45 === 0;
    const rIn = scopeR * (isMajor ? 0.68 : 0.78);
    const rOut = scopeR * 0.92;
    ctx.strokeStyle = isMajor
      ? 'rgba(253, 224, 71, 0.7)'
      : 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = isMajor ? 1.5 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rIn, cy + 4 - Math.sin(rad) * rIn);
    ctx.lineTo(cx + Math.cos(rad) * rOut, cy + 4 - Math.sin(rad) * rOut);
    ctx.stroke();
  }

  // Power sector wedge behind needle
  const rad = (angleDeg * Math.PI) / 180;
  const powerR = scopeR * (0.2 + (powerPct / 100) * 0.72);
  ctx.fillStyle = canFire
    ? 'rgba(249, 115, 22, 0.28)'
    : 'rgba(148, 163, 184, 0.18)';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 4);
  ctx.arc(cx, cy + 4, powerR, -rad - 0.14, -rad + 0.14);
  ctx.closePath();
  ctx.fill();

  // Live glowing turret elevation needle
  const nx = cx + Math.cos(rad) * (scopeR * 0.88);
  const ny = cy + 4 - Math.sin(rad) * (scopeR * 0.88);
  ctx.strokeStyle = canFire ? '#fef08a' : '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 4);
  ctx.lineTo(nx, ny);
  ctx.stroke();

  // Tip glow dot
  ctx.fillStyle = canFire ? '#f97316' : '#64748b';
  ctx.beginPath();
  ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Center pivot cap
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Bottom mini wind vector bar inside lower CRT
  const windNorm = Math.max(-1, Math.min(1, wind / 25));
  const barY = cy + 16;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(cx - 22, barY, 44, 5);
  if (Math.abs(windNorm) > 0.02) {
    ctx.fillStyle = '#38bdf8';
    const bw = Math.round(Math.abs(windNorm) * 20);
    if (windNorm > 0) {
      ctx.fillRect(cx, barY + 1, bw, 3);
    } else {
      ctx.fillRect(cx - bw, barY + 1, bw, 3);
    }
  }
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(cx, barY, 1, 5);

  // Subtle horizontal CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }

  ctx.restore();
}
