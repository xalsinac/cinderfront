import type { LaserBeam, Particle, Projectile, WeaponId } from './types';

/**
 * Custom per-weapon muzzle launch particle effects
 */
export function spawnMuzzleEffect(
  particles: Particle[],
  x: number,
  y: number,
  angleRad: number,
  weaponId: WeaponId
): void {
  const cos = Math.cos(angleRad);
  const sin = -Math.sin(angleRad);

  if (weaponId === 'dirt') {
    const cols = ['#92400e', '#78350f', '#b45309', '#64748b'];
    for (let i = 0; i < 10; i++) {
      const a = angleRad + (Math.random() - 0.5) * 0.7;
      const sp = 28 + Math.random() * 55;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: -Math.sin(a) * sp,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        size: 2,
        color: cols[i % cols.length],
        gravity: 130,
      });
    }
    return;
  }

  if (weaponId === 'gumgum') {
    const cols = ['#fdf2f8', '#f472b6', '#ec4899'];
    for (let i = 0; i < 10; i++) {
      const a = angleRad + (Math.random() - 0.5) * 0.9;
      const sp = 25 + Math.random() * 55;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: -Math.sin(a) * sp,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        size: 2,
        color: cols[i % cols.length],
        gravity: 30,
        glow: true,
      });
    }
    return;
  }

  if (weaponId === 'splitter' || weaponId === 'laser') {
    const cols = ['#ffffff', '#e0f2fe', '#38bdf8', '#06b6d4'];
    const count = weaponId === 'laser' ? 16 : 11;
    for (let i = 0; i < count; i++) {
      const a = angleRad + (Math.random() - 0.5) * 1.1;
      const sp = 35 + Math.random() * 85;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: -Math.sin(a) * sp,
        life: 0.2 + Math.random() * 0.22,
        maxLife: 0.42,
        size: 2,
        color: cols[i % cols.length],
        gravity: 10,
        glow: true,
      });
    }
    return;
  }

  if (weaponId === 'bunker') {
    const cols = ['#ecfccb', '#a3e635', '#65a30d', '#f97316'];
    for (let i = 0; i < 12; i++) {
      const a = angleRad + (Math.random() - 0.5) * 0.65;
      const sp = 35 + Math.random() * 75;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: -Math.sin(a) * sp,
        life: 0.24 + Math.random() * 0.22,
        maxLife: 0.46,
        size: 2,
        color: cols[i % cols.length],
        gravity: 40,
        glow: true,
      });
    }
    return;
  }

  if (weaponId === 'napalm') {
    const cols = ['#fef08a', '#fb923c', '#dc2626', '#1e293b'];
    for (let i = 0; i < 14; i++) {
      const a = angleRad + (Math.random() - 0.5) * 0.8;
      const sp = 30 + Math.random() * 70;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: -Math.sin(a) * sp,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
        size: i % 3 === 0 ? 3 : 2,
        color: cols[i % cols.length],
        gravity: -15,
        glow: i % 4 < 3,
      });
    }
    return;
  }

  if (weaponId === 'nuke' || weaponId === 'tactical_nuke') {
    const isTactical = weaponId === 'tactical_nuke';
    const count = isTactical ? 22 : 15;
    const cols = isTactical
      ? ['#ffffff', '#fef08a', '#f43f5e', '#fb923c', '#e2e8f0']
      : ['#fef08a', '#a855f7', '#fb923c', '#cbd5e1'];
    for (let i = 0; i < count; i++) {
      // Rocket launch plume + backblast
      const backblast = i % 3 === 0 ? -1 : 1;
      const spread = (Math.random() - 0.5) * 0.75;
      const sp = 35 + Math.random() * (isTactical ? 95 : 70);
      particles.push({
        x: x - cos * (backblast < 0 ? 6 : 0),
        y: y - sin * (backblast < 0 ? 6 : 0),
        vx: Math.cos(angleRad + spread) * sp * backblast,
        vy: -Math.sin(angleRad + spread) * sp * backblast,
        life: 0.3 + Math.random() * 0.35,
        maxLife: 0.65,
        size: i % 2 === 0 ? 3 : 2,
        color: cols[i % cols.length],
        gravity: 25,
        glow: i % 3 !== 2,
      });
    }
    return;
  }

  // Standard, Heavy, MIRV, Roller: crisp fiery muzzle cone
  const isHeavy = weaponId === 'heavy' || weaponId === 'mirv';
  const count = isHeavy ? 14 : 9;
  const cols =
    weaponId === 'mirv'
      ? ['#fef08a', '#f59e0b', '#e2e8f0']
      : weaponId === 'roller'
        ? ['#f8fafc', '#cbd5e1', '#fb923c']
        : ['#ffffff', '#fde047', '#f97316', '#94a3b8'];

  for (let i = 0; i < count; i++) {
    const a = angleRad + (Math.random() - 0.5) * 0.6;
    const sp = 32 + Math.random() * (isHeavy ? 80 : 60);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: -Math.sin(a) * sp,
      life: 0.2 + Math.random() * 0.24,
      maxLife: 0.44,
      size: isHeavy && i % 3 === 0 ? 3 : 2,
      color: cols[i % cols.length],
      gravity: 40,
      glow: i % 3 < 2,
    });
  }
}

/**
 * Custom per-weapon in-flight trail particles spawned each frame
 */
export function spawnProjectileTrailParticle(
  particles: Particle[],
  p: Projectile
): void {
  const id = p.weaponId;

  if (id === 'dirt') {
    if (Math.random() < 0.55) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 4,
        y: p.y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 16,
        vy: 6 + Math.random() * 14,
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5,
        size: 2,
        color: Math.random() < 0.6 ? '#92400e' : '#78350f',
        gravity: 120,
      });
    }
    return;
  }

  if (id === 'gumgum') {
    if (Math.random() < 0.45) {
      particles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 10,
        life: 0.25 + Math.random() * 0.15,
        maxLife: 0.4,
        size: 2,
        color: Math.random() < 0.5 ? '#f472b6' : '#fbcfe8',
        gravity: -8,
        glow: true,
      });
    }
    return;
  }

  if (id === 'splitter') {
    if (Math.random() < 0.65) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 3,
        y: p.y + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 26,
        vy: (Math.random() - 0.5) * 26,
        life: 0.16 + Math.random() * 0.14,
        maxLife: 0.3,
        size: 2,
        color: Math.random() < 0.4 ? '#ffffff' : '#38bdf8',
        gravity: 0,
        glow: true,
      });
    }
    return;
  }

  if (id === 'mirv') {
    if (Math.random() < 0.6) {
      particles.push({
        x: p.x + (Math.random() - 0.5) * 2,
        y: p.y + (Math.random() - 0.5) * 2,
        vx: (Math.random() - 0.5) * 10,
        vy: -6 - Math.random() * 8,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.48,
        size: p.hasSplit ? 2 : 3,
        color: Math.random() < 0.5 ? '#fde047' : '#f59e0b',
        gravity: -6,
        glow: true,
      });
    }
    return;
  }

  if (id === 'napalm') {
    if (Math.random() < 0.75) {
      const isSmoke = Math.random() < 0.35;
      particles.push({
        x: p.x + (Math.random() - 0.5) * 3,
        y: p.y + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 14,
        vy: isSmoke ? -18 : 8 + Math.random() * 14,
        life: 0.24 + Math.random() * 0.24,
        maxLife: 0.48,
        size: isSmoke ? 3 : 2,
        color: isSmoke
          ? '#334155'
          : Math.random() < 0.5
            ? '#fb923c'
            : '#fef08a',
        gravity: isSmoke ? -18 : 60,
        glow: !isSmoke,
      });
    }
    return;
  }

  if (id === 'roller') {
    if (p.rolling) {
      // Ground friction sparks while rolling downhill!
      if (Math.random() < 0.85) {
        particles.push({
          x: p.x,
          y: p.y + 3,
          vx: -(p.rollDir ?? 1) * (20 + Math.random() * 35),
          vy: -14 - Math.random() * 24,
          life: 0.2 + Math.random() * 0.18,
          maxLife: 0.38,
          size: 2,
          color: Math.random() < 0.6 ? '#fef08a' : '#cbd5e1',
          gravity: 140,
          glow: true,
        });
      }
    } else if (Math.random() < 0.4) {
      particles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 10,
        vy: -5,
        life: 0.25,
        maxLife: 0.25,
        size: 2,
        color: '#94a3b8',
        gravity: -8,
      });
    }
    return;
  }

  if (id === 'bunker') {
    if (Math.random() < 0.65) {
      particles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 12,
        vy: -4 - Math.random() * 8,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        size: 2,
        color: Math.random() < 0.55 ? '#a3e635' : '#64748b',
        gravity: -5,
        glow: true,
      });
    }
    return;
  }

  if (id === 'nuke' || id === 'tactical_nuke') {
    const isTactical = id === 'tactical_nuke';
    if (Math.random() < (isTactical ? 0.95 : 0.75)) {
      const smoke = Math.random() < 0.45;
      particles.push({
        x: p.x + (Math.random() - 0.5) * 3,
        y: p.y + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 16,
        vy: -8 - Math.random() * 14,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: smoke ? (isTactical ? 4 : 3) : 2,
        color: smoke
          ? '#64748b'
          : isTactical
            ? Math.random() < 0.5
              ? '#fef08a'
              : '#f43f5e'
            : Math.random() < 0.5
              ? '#fde047'
              : '#a855f7',
        gravity: -14,
        glow: !smoke,
      });
    }
    return;
  }

  // Standard & Heavy
  const isHeavy = id === 'heavy';
  if (Math.random() < (isHeavy ? 0.72 : 0.45)) {
    const isSmoke = isHeavy && Math.random() < 0.55;
    particles.push({
      x: p.x,
      y: p.y,
      vx: (Math.random() - 0.5) * 12,
      vy: -6 - Math.random() * 10,
      life: 0.26 + Math.random() * 0.24,
      maxLife: 0.5,
      size: isSmoke ? 3 : 2,
      color: isSmoke
        ? '#475569'
        : isHeavy
          ? '#ef4444'
          : '#fb923c',
      gravity: -10,
      glow: !isSmoke,
    });
  }
}

/**
 * Draw bespoke trail + animated pixel-art sprite for every single weapon
 */
export function drawProjectileVisual(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  nowMs: number
): void {
  drawCustomTrail(ctx, p, nowMs);

  const angle = p.rolling
    ? p.age * 16 * (p.rollDir ?? 1)
    : Math.atan2(p.vy, p.vx);

  switch (p.weaponId) {
    case 'standard':
      drawStandardShell(ctx, p.x, p.y, angle, nowMs);
      break;
    case 'heavy':
      drawHeavyBomb(ctx, p.x, p.y, angle, nowMs);
      break;
    case 'splitter':
      drawSplitterProjectile(ctx, p, angle, nowMs);
      break;
    case 'mirv':
      drawMirvProjectile(ctx, p, angle, nowMs);
      break;
    case 'dirt':
      drawDirtBall(ctx, p.x, p.y, p.age * 7);
      break;
    case 'gumgum':
      drawGumGumSphere(ctx, p, nowMs);
      break;
    case 'roller':
      drawRollerWheel(ctx, p, nowMs);
      break;
    case 'napalm':
      drawNapalmProjectile(ctx, p, angle, nowMs);
      break;
    case 'bunker':
      drawBunkerBuster(ctx, p, angle, nowMs);
      break;
    case 'nuke':
      drawNuclearWarhead(ctx, p.x, p.y, angle, false, nowMs);
      break;
    case 'tactical_nuke':
      drawNuclearWarhead(ctx, p.x, p.y, angle, true, nowMs);
      break;
    default:
      drawStandardShell(ctx, p.x, p.y, angle, nowMs);
      break;
  }
}

function drawCustomTrail(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  nowMs: number
): void {
  const trail = p.trail;
  if (trail.length < 2) return;

  ctx.save();
  if (p.weaponId === 'splitter') {
    // Crackling cyan plasma ribbon
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = p.hasSplit ? 1.5 : 2.2;
    ctx.beginPath();
    for (let i = 0; i < trail.length; i++) {
      const jitter =
        i > 0 && i < trail.length - 1
          ? Math.sin(nowMs * 0.05 + i * 3.1) * 1.6
          : 0;
      if (i === 0) ctx.moveTo(trail[i].x, trail[i].y);
      else ctx.lineTo(trail[i].x + jitter, trail[i].y + jitter);
    }
    ctx.globalAlpha = 0.75;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (p.weaponId === 'gumgum') {
    // Bouncy pink bubble rings
    for (let i = 0; i < trail.length; i += 2) {
      const t = (i + 1) / trail.length;
      ctx.globalAlpha = t * 0.65;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(trail[i].x, trail[i].y, 1.2 + t * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (p.weaponId === 'bunker') {
    // Kinetic lime-green pulse rings along trajectory
    for (let i = 0; i < trail.length; i += 2) {
      const t = (i + 1) / trail.length;
      ctx.globalAlpha = t * 0.7;
      ctx.fillStyle = i % 4 === 0 ? '#d9f99d' : '#84cc16';
      ctx.fillRect(Math.round(trail[i].x) - 1, Math.round(trail[i].y) - 1, 2, 2);
    }
    ctx.restore();
    return;
  }

  if (p.weaponId === 'dirt') {
    for (let i = 0; i < trail.length; i += 2) {
      const t = (i + 1) / trail.length;
      ctx.globalAlpha = t * 0.55;
      ctx.fillStyle = '#92400e';
      ctx.fillRect(Math.round(trail[i].x) - 1, Math.round(trail[i].y) - 1, 2, 2);
    }
    ctx.restore();
    return;
  }

  if (p.weaponId === 'tactical_nuke' || p.weaponId === 'nuke') {
    const isTac = p.weaponId === 'tactical_nuke';
    for (let i = 0; i < trail.length; i++) {
      const t = (i + 1) / trail.length;
      ctx.globalAlpha = t * 0.8;
      ctx.fillStyle =
        i % 3 === 0
          ? isTac
            ? '#f43f5e'
            : '#a855f7'
          : '#fef08a';
      const sz = isTac ? Math.max(2, Math.round(t * 4)) : Math.max(2, Math.round(t * 3));
      ctx.fillRect(
        Math.round(trail[i].x - sz / 2),
        Math.round(trail[i].y - sz / 2),
        sz,
        sz
      );
    }
    ctx.restore();
    return;
  }

  // Default tapered pixel trail (standard, heavy, mirv, roller, napalm)
  const colorMap: Record<WeaponId, string> = {
    standard: '#fb923c',
    heavy: '#ef4444',
    splitter: '#38bdf8',
    mirv: '#f59e0b',
    dirt: '#b45309',
    gumgum: '#ec4899',
    roller: '#cbd5e1',
    napalm: '#f97316',
    laser: '#22d3ee',
    bunker: '#84cc16',
    nuke: '#a855f7',
    tactical_nuke: '#f43f5e',
  };
  const col = colorMap[p.weaponId];
  for (let i = 0; i < trail.length; i++) {
    const t = (i + 1) / trail.length;
    ctx.globalAlpha = t * 0.65;
    ctx.fillStyle = col;
    const sz = p.weaponId === 'heavy' ? Math.max(2, Math.round(t * 3)) : 2;
    ctx.fillRect(
      Math.round(trail[i].x - sz / 2),
      Math.round(trail[i].y - sz / 2),
      sz,
      sz
    );
  }
  ctx.restore();
}

function drawStandardShell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  nowMs: number
): void {
  const flicker = Math.sin(nowMs * 0.04) > 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);

  // Tiny ember tail
  ctx.fillStyle = flicker ? '#fef08a' : '#f97316';
  ctx.fillRect(-6, -1, flicker ? 3 : 2, 2);

  // Outline
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4, -2.5, 9, 5);
  // Brass casing & steel shell
  ctx.fillStyle = '#d97706';
  ctx.fillRect(-3, -1.5, 3, 3);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, -1.5, 3, 3);
  // Copper-red pointed tip
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(3, -1.5, 2, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, -0.5, 1, 1);

  ctx.restore();
}

function drawHeavyBomb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  nowMs: number
): void {
  const flicker = Math.sin(nowMs * 0.05) > 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);

  // Sputtering fuse spark
  ctx.fillStyle = flicker ? '#fef08a' : '#ef4444';
  ctx.fillRect(-8, -1.5, 3, 3);

  // Tail fins
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-6, -4.5, 3, 9);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-5, -3.5, 2, 7);

  // Fat iron bomb body
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4, -3.5, 10, 7);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-3, -2.5, 8, 5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-2, -2.5, 6, 1.5);

  // Bold crimson stripe & brass nose
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(1, -2.5, 2.5, 5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(5, -1.5, 2, 3);

  ctx.restore();
}

function drawSplitterProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  angle: number,
  nowMs: number
): void {
  const pulse = Math.sin(nowMs * 0.04) > 0;
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.rotate(angle);

  if (!p.hasSplit) {
    // Glowing cyan aura around tri-pod
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(-6, -4.5, 13, 9);
    // Metallic canister
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-5, -3, 10, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-4, -2, 6, 4);
    // 3 cyan warhead tips peeking out front
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(2, -3, 3, 2);
    ctx.fillRect(3, -1, 3, 2);
    ctx.fillRect(2, 1, 3, 2);
    ctx.fillStyle = pulse ? '#ffffff' : '#7dd3fc';
    ctx.fillRect(4, -0.5, 2, 1);
  } else {
    // Sleek cyan plasma dart after splitting
    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.fillRect(-4, -2.5, 9, 5);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-3, -1.5, 7, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -0.5, 5, 1);
  }
  ctx.restore();
}

function drawMirvProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  angle: number,
  nowMs: number
): void {
  const blink = Math.sin(nowMs * 0.03) > 0;
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.rotate(angle);

  if (!p.hasSplit) {
    // Heavy MIRV carrier bus
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -4, 13, 8);
    // Fins
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-6, -5, 3, 10);
    // Armored body with golden payload stripes
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-4, -3, 8, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2, -3, 2, 6);
    ctx.fillRect(1, -3, 2, 6);
    // Nose cone & pulsing beacon
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(4, -2, 3, 4);
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, -1, 2, 2);
    }
  } else {
    // Individual golden bomblet
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-3, -2, 7, 4);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-2, -1, 4, 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(2, -1, 2, 2);
  }
  ctx.restore();
}

function drawDirtBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spinAngle: number
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(spinAngle);

  // Chunky pixel-art earthen clod sphere
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-3, -3, 6, 6);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(-3, -3, 4, 3);
  // Embedded pebble & grass fleck
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 2, 2);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(-2, -4, 3, 2);

  ctx.restore();
}

function drawGumGumSphere(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  nowMs: number
): void {
  const speed = Math.hypot(p.vx, p.vy);
  const stretch = Math.min(1.28, 1 + speed / 1200);
  const squash = 1 / stretch;
  const angle = Math.atan2(p.vy, p.vx);
  const pulse = 1 + Math.sin(nowMs * 0.025) * 0.08;

  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.rotate(angle);
  ctx.scale(stretch * pulse, squash * pulse);

  // Dark outline + vibrant glossy magenta elastic ball
  ctx.fillStyle = '#1f1224';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f9a8d4';
  ctx.fillRect(-2, -2, 2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-2, -2, 1, 1);

  ctx.restore();
}

function drawRollerWheel(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  nowMs: number
): void {
  const spin = p.rolling
    ? (p.rollDist ?? 0) * 0.25 * (p.rollDir ?? 1)
    : p.age * 14;
  const blink = Math.sin(nowMs * 0.03) > 0;

  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.rotate(spin);

  // 8 protruding steel spikes
  ctx.fillStyle = '#cbd5e1';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -1, 12, 2);
  }

  // Heavy dark iron wheel hub
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Armed blinking red core LED
  ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
  ctx.fillRect(-1.5, -1.5, 3, 3);
  if (blink) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-0.5, -0.5, 1, 1);
  }

  ctx.restore();
}

function drawNapalmProjectile(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  angle: number,
  nowMs: number
): void {
  const flicker = Math.sin(nowMs * 0.05) > 0;
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));

  if (!p.isNapalmDrop) {
    // Tumbling crimson fuel canister with roaring flame cap
    ctx.rotate(p.age * 9);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4.5, -3.5, 9, 7);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-3.5, -2.5, 7, 5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-1.5, -2.5, 3, 5);
    // Flame venting from canister
    ctx.fillStyle = flicker ? '#fef08a' : '#f97316';
    ctx.fillRect(3, -2, 3, 4);
  } else {
    // Blazing liquid fire droplet aligned to velocity
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.fillRect(-5, -3, 9, 6);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-4, -2, 7, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, -1, 3, 2);
  }
  ctx.restore();
}

function drawBunkerBuster(
  ctx: CanvasRenderingContext2D,
  p: Projectile,
  angle: number,
  nowMs: number
): void {
  const drillPhase = Math.floor(nowMs * 0.03) % 2;
  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  ctx.rotate(angle);

  // Kinetic booster flame
  ctx.fillStyle = drillPhase === 0 ? '#d9f99d' : '#84cc16';
  ctx.fillRect(-9, -1.5, 4, 3);

  // Armored rear casing with lime hazard bands
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-6, -3.5, 13, 7);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-5, -2.5, 6, 5);
  ctx.fillStyle = '#a3e635';
  ctx.fillRect(-3, -2.5, 2, 5);

  // Animated spiral steel drill tip
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(1, -2.5, 3, 5);
  ctx.fillRect(4, -1.5, 3, 3);
  ctx.fillRect(7, -0.5, 2, 1);
  // Scrolling dark drill flutes
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(1 + drillPhase, -2, 1, 4);
  ctx.fillRect(4 + drillPhase, -1, 1, 2);

  ctx.restore();
}

function drawNuclearWarhead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  isTactical: boolean,
  nowMs: number
): void {
  const flicker = Math.sin(nowMs * 0.045) > 0;
  const scale = isTactical ? 1.35 : 0.95;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Subtle danger glow halo
  ctx.fillStyle = isTactical
    ? 'rgba(244, 63, 94, 0.25)'
    : 'rgba(168, 85, 247, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Roaring thruster flame behind tail
  ctx.fillStyle = flicker ? '#fef08a' : '#fb923c';
  ctx.fillRect(-10 - (flicker ? 4 : 1), -1.5, flicker ? 6 : 3, 3);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-9, -2.5, 2, 5);

  // Swept stabilizer tail fins
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-7, -5.5, 3, 11);
  ctx.fillStyle = isTactical ? '#f43f5e' : '#a855f7';
  ctx.fillRect(-6, -4.5, 2, 9);

  // Warhead dark outline
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-6, -3.5, 13, 7);

  // Metallic hull
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(-5, -2.5, 9, 5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-5, 0.5, 9, 2);

  // Yellow & black nuclear hazard band
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-2, -2.5, 4, 5);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-1, -2.5, 1, 2);
  ctx.fillRect(0, 0.5, 1, 2);

  // Pointed crimson/orange warhead nose cone
  ctx.fillStyle = isTactical ? '#dc2626' : '#f97316';
  ctx.fillRect(4, -2.5, 2, 5);
  ctx.fillRect(6, -1.5, 2, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(7, -0.5, 1.5, 1);

  ctx.restore();
}

/**
 * Upgraded multi-layered sci-fi Laser Beam with muzzle star-flare & pulsing plasma rings
 */
export function drawLaserBeamVisual(
  ctx: CanvasRenderingContext2D,
  lb: LaserBeam,
  nowMs: number
): void {
  const alpha = Math.max(0, 1 - lb.age / lb.duration);
  const pulse = 1 + Math.sin(nowMs * 0.08) * 0.15;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Outer wide teal-cyan plasma glow
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.45)';
  ctx.lineWidth = (12 * alpha + 2) * pulse;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lb.x1, lb.y1);
  ctx.lineTo(lb.x2, lb.y2);
  ctx.stroke();

  // Mid electric cyan beam
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 5.5 * alpha + 1;
  ctx.beginPath();
  ctx.moveTo(lb.x1, lb.y1);
  ctx.lineTo(lb.x2, lb.y2);
  ctx.stroke();

  // Razor-sharp pure white core
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2 * alpha + 0.6;
  ctx.beginPath();
  ctx.moveTo(lb.x1, lb.y1);
  ctx.lineTo(lb.x2, lb.y2);
  ctx.stroke();

  // Pulsing energy nodes traveling down the beam
  const dx = lb.x2 - lb.x1;
  const dy = lb.y2 - lb.y1;
  const len = Math.hypot(dx, dy);
  if (len > 10) {
    const ux = dx / len;
    const uy = dy / len;
    const step = 36;
    const offset = (lb.age * 420) % step;
    ctx.fillStyle = '#e0f2fe';
    for (let d = offset; d < len; d += step) {
      const nx = lb.x1 + ux * d;
      const ny = lb.y1 + uy * d;
      ctx.fillRect(Math.round(nx) - 2, Math.round(ny) - 2, 4, 4);
    }
  }

  // Bright muzzle lens star-flare at barrel origin
  const flareR = 9 * alpha + 3;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(lb.x1 - flareR), Math.round(lb.y1 - 1), Math.round(flareR * 2), 2);
  ctx.fillRect(Math.round(lb.x1 - 1), Math.round(lb.y1 - flareR), 2, Math.round(flareR * 2));
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(lb.x1, lb.y1, flareR * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
