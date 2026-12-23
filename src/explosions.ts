import type { Particle, WeaponId } from './types';

export type ExplosionKind = WeaponId | 'tank_kill';

export interface ExplosionEffect {
  x: number;
  y: number;
  kind: ExplosionKind;
  radius: number;
  age: number;
  duration: number;
  seed: number;
}

function drawPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  pixelSize = 2
): void {
  if (r <= 0.5) return;
  ctx.fillStyle = color;
  const r2 = r * r;
  const steps = Math.ceil(r / pixelSize);
  const bx = Math.round(cx / pixelSize) * pixelSize;
  const by = Math.round(cy / pixelSize) * pixelSize;

  for (let dy = -steps; dy <= steps; dy++) {
    for (let dx = -steps; dx <= steps; dx++) {
      const px = dx * pixelSize;
      const py = dy * pixelSize;
      if (px * px + py * py <= r2) {
        ctx.fillRect(bx + px, by + py, pixelSize, pixelSize);
      }
    }
  }
}

function drawPixelRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  thickness: number,
  color: string,
  pixelSize = 2
): void {
  if (r <= 1) return;
  ctx.fillStyle = color;
  const outer2 = r * r;
  const inner = Math.max(0, r - thickness);
  const inner2 = inner * inner;
  const steps = Math.ceil(r / pixelSize);
  const bx = Math.round(cx / pixelSize) * pixelSize;
  const by = Math.round(cy / pixelSize) * pixelSize;

  for (let dy = -steps; dy <= steps; dy++) {
    for (let dx = -steps; dx <= steps; dx++) {
      const px = dx * pixelSize;
      const py = dy * pixelSize;
      const d2 = px * px + py * py;
      if (d2 <= outer2 && d2 >= inner2) {
        ctx.fillRect(bx + px, by + py, pixelSize, pixelSize);
      }
    }
  }
}

export function createExplosionEffect(
  x: number,
  y: number,
  kind: ExplosionKind,
  radius: number
): ExplosionEffect {
  const durationMap: Record<ExplosionKind, number> = {
    standard: 0.55,
    heavy: 0.85,
    splitter: 0.48,
    mirv: 0.56,
    dirt: 0.65,
    gumgum: 0.52,
    roller: 0.65,
    napalm: 0.72,
    laser: 0.4,
    bunker: 0.88,
    nuke: 1.85,
    tactical_nuke: 2.65,
    tank_kill: 0.95,
  };

  return {
    x,
    y,
    kind,
    radius: Math.max(12, radius),
    age: 0,
    duration: durationMap[kind],
    seed: Math.random() * 100,
  };
}

export function spawnWeaponParticles(
  particles: Particle[],
  x: number,
  y: number,
  kind: ExplosionKind,
  radius: number,
  teamColor = '#f97316'
): void {
  if (kind === 'dirt') {
    // Tumbling earth clods & pebbles, no fire
    const colors = ['#784629', '#a16207', '#b45309', '#64748b'];
    for (let i = 0; i < 28; i++) {
      const angle = -Math.PI * Math.random();
      const speed = 35 + Math.random() * 95;
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        size: Math.random() < 0.4 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 210,
      });
    }
    return;
  }

  if (kind === 'splitter') {
    // High-speed electric cyan sparks
    const colors = ['#e0f2fe', '#38bdf8', '#0284c7', '#a5f3fc'];
    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 55 + Math.random() * 120;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.22 + Math.random() * 0.28,
        maxLife: 0.5,
        size: 2,
        color: colors[i % colors.length],
        gravity: 35,
        glow: true,
      });
    }
    return;
  }

  if (kind === 'tactical_nuke') {
    // Colossal thermonuclear shock debris + plasma + ash fallout
    const colors = [
      '#ffffff',
      '#fef08a',
      '#fb923c',
      '#f43f5e',
      '#38bdf8',
      '#a855f7',
      '#475569',
    ];
    for (let i = 0; i < 135; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 240;
      particles.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        life: 0.95 + Math.random() * 1.45,
        maxLife: 2.4,
        size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 55,
        glow: i % 7 < 4,
      });
    }
    return;
  }

  if (kind === 'nuke') {
    // Massive radioactive embers + ash + plasma sparks
    const colors = ['#fef08a', '#f97316', '#a855f7', '#e879f9', '#475569'];
    for (let i = 0; i < 75; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 165;
      particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 45,
        life: 0.7 + Math.random() * 0.95,
        maxLife: 1.65,
        size: Math.random() < 0.4 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 65,
        glow: i % 5 < 3,
      });
    }
    return;
  }

  if (kind === 'heavy') {
    // Heavy debris chunks + intense red/gold embers + dark smoke
    const colors = ['#fef08a', '#f97316', '#dc2626', '#475569', '#1e293b'];
    for (let i = 0; i < 46; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 135;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0.45 + Math.random() * 0.55,
        maxLife: 1.0,
        size: Math.random() < 0.45 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 165,
        glow: i % 5 < 2,
      });
    }
    return;
  }

  if (kind === 'tank_kill') {
    // Hull armor fragments + fire + smoke
    const colors = [teamColor, '#fde047', '#f97316', '#ef4444', '#334155'];
    for (let i = 0; i < 48; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.5 + Math.random() * 0.65,
        maxLife: 1.15,
        size: i % 4 === 0 ? 4 : 2,
        color: colors[i % colors.length],
        gravity: 175,
        glow: i % 4 === 1,
      });
    }
    return;
  }

  if (kind === 'gumgum') {
    // Vibrant pink/magenta elastic pop sparks
    const colors = ['#fbcfe8', '#f472b6', '#ec4899', '#c026d3'];
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 115;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.32 + Math.random() * 0.35,
        maxLife: 0.67,
        size: Math.random() < 0.4 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 110,
        glow: true,
      });
    }
    return;
  }

  if (kind === 'napalm') {
    // Wide fiery embers & dark smoke
    const colors = ['#fef08a', '#fb923c', '#ef4444', '#b91c1c', '#334155'];
    for (let i = 0; i < 36; i++) {
      const angle = -Math.PI * Math.random();
      const speed = 25 + Math.random() * 90;
      particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0.45 + Math.random() * 0.5,
        maxLife: 0.95,
        size: Math.random() < 0.5 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 75,
        glow: i % 5 < 3,
      });
    }
    return;
  }

  if (kind === 'bunker') {
    // Seismic upward rock & lime-gold shock debris
    const colors = ['#d9f99d', '#84cc16', '#f97316', '#64748b', '#784629'];
    for (let i = 0; i < 48; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 45 + Math.random() * 145;
      particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0.5 + Math.random() * 0.55,
        maxLife: 1.05,
        size: Math.random() < 0.45 ? 3 : 2,
        color: colors[i % colors.length],
        gravity: 190,
        glow: i % 5 < 2,
      });
    }
    return;
  }

  if (kind === 'roller') {
    // Metallic sparks + orange fire
    const colors = ['#f8fafc', '#cbd5e1', '#fb923c', '#ef4444'];
    for (let i = 0; i < 32; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 125;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 25,
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75,
        size: 2,
        color: colors[i % colors.length],
        gravity: 150,
        glow: i % 2 === 0,
      });
    }
    return;
  }

  if (kind === 'laser') {
    const colors = ['#ecfeff', '#22d3ee', '#06b6d4'];
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 85;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.2 + Math.random() * 0.25,
        maxLife: 0.45,
        size: 2,
        color: colors[i % colors.length],
        gravity: 20,
        glow: true,
      });
    }
    return;
  }

  // Standard shell: crisp sparks & smoke puffs
  const colors = ['#fef08a', '#fb923c', '#ef4444', '#64748b'];
  const count = Math.max(18, Math.round(radius * 1.1));
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 22 + Math.random() * 95;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      life: 0.3 + Math.random() * 0.4,
      maxLife: 0.7,
      size: Math.random() < 0.3 ? 3 : 2,
      color: colors[i % colors.length],
      gravity: 135,
      glow: i % 4 < 2,
    });
  }
}

export function renderExplosionEffect(
  ctx: CanvasRenderingContext2D,
  fx: ExplosionEffect
): void {
  const t = Math.min(1, fx.age / fx.duration);
  const { x, y, radius, kind } = fx;

  ctx.save();

  if (kind === 'standard') {
    // Stage 1: bright flash, Stage 2: orange fireball, Stage 3: rising smoke puffs
    if (t < 0.25) {
      const r = radius * (0.45 + t * 2.4);
      drawPixelCircle(ctx, x, y, r, '#fb923c', 2);
      drawPixelCircle(ctx, x, y, r * 0.62, '#fef08a', 2);
      drawPixelCircle(ctx, x, y, r * 0.3, '#ffffff', 2);
    } else {
      const fade = 1 - (t - 0.25) / 0.75;
      ctx.globalAlpha = fade;
      const rise = (t - 0.25) * 18;
      drawPixelCircle(ctx, x - 5, y - rise, radius * 0.55 * fade, '#475569', 2);
      drawPixelCircle(ctx, x + 5, y - rise * 0.8, radius * 0.5 * fade, '#64748b', 2);
      if (t < 0.55) {
        drawPixelCircle(ctx, x, y - rise * 0.3, radius * 0.45 * fade, '#f97316', 2);
      }
    }
  } else if (kind === 'heavy') {
    // Expanding shockwave ring + layered crimson/gold fireball + heavy smoke column
    const shockR = radius * (0.4 + t * 1.45);
    if (t < 0.45) {
      ctx.globalAlpha = 1 - t / 0.45;
      drawPixelRing(ctx, x, y, shockR, 3, '#fde047', 2);
    }

    if (t < 0.5) {
      const p = t / 0.5;
      ctx.globalAlpha = 1;
      const coreR = radius * (0.5 + Math.sin(p * Math.PI) * 0.6);
      drawPixelCircle(ctx, x, y, coreR, '#dc2626', 2);
      drawPixelCircle(ctx, x, y - 2, coreR * 0.72, '#f97316', 2);
      drawPixelCircle(ctx, x, y - 3, coreR * 0.42, '#fef08a', 2);
      if (t < 0.14) {
        drawPixelCircle(ctx, x, y, coreR * 0.35, '#ffffff', 2);
      }
    }

    if (t > 0.2) {
      const p = (t - 0.2) / 0.8;
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.85);
      const lift = p * 28;
      drawPixelCircle(ctx, x - 9, y - lift, radius * 0.48, '#334155', 2);
      drawPixelCircle(ctx, x + 9, y - lift * 0.85, radius * 0.44, '#475569', 2);
      drawPixelCircle(ctx, x, y - lift * 1.25, radius * 0.52, '#1e293b', 2);
    }
  } else if (kind === 'splitter') {
    // Electric cyan plasma burst + crackling pixel bolts
    const ringR = radius * (0.3 + t * 1.4);
    ctx.globalAlpha = 1 - t;
    drawPixelRing(ctx, x, y, ringR, 2, '#38bdf8', 2);

    if (t < 0.35) {
      drawPixelCircle(ctx, x, y, radius * (0.6 - t), '#7dd3fc', 2);
      drawPixelCircle(ctx, x, y, radius * (0.35 - t * 0.6), '#ffffff', 2);
    }

    // 6 crackling radial electric arcs
    ctx.strokeStyle = t < 0.3 ? '#ffffff' : '#38bdf8';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const baseA = (i / 6) * Math.PI * 2 + fx.seed;
      const len = radius * (0.5 + t * 0.9);
      const midX = x + Math.cos(baseA + 0.18) * (len * 0.55);
      const midY = y + Math.sin(baseA + 0.18) * (len * 0.55);
      const endX = x + Math.cos(baseA) * len;
      const endY = y + Math.sin(baseA) * len;
      ctx.beginPath();
      ctx.moveTo(Math.round(x), Math.round(y));
      ctx.lineTo(Math.round(midX), Math.round(midY));
      ctx.lineTo(Math.round(endX), Math.round(endY));
      ctx.stroke();
    }
  } else if (kind === 'mirv') {
    // Golden-amber carpet bomb flash + crisp shock ring
    const ringR = radius * (0.35 + t * 1.45);
    ctx.globalAlpha = 1 - t;
    drawPixelRing(ctx, x, y, ringR, 2, '#f59e0b', 2);
    if (t < 0.45) {
      drawPixelCircle(ctx, x, y, radius * (0.65 - t * 0.8), '#fb923c', 2);
      drawPixelCircle(ctx, x, y, radius * (0.35 - t * 0.45), '#fef08a', 2);
    }
  } else if (kind === 'dirt') {
    // Billowing earthen dust cloud expanding horizontally and rising gently
    const fade = 1 - t;
    ctx.globalAlpha = fade * 0.85;
    const spread = radius * (0.35 + t * 0.9);
    const lift = t * 14;
    drawPixelCircle(ctx, x - spread * 0.5, y - lift * 0.6, radius * 0.42 * fade + 3, '#92400e', 2);
    drawPixelCircle(ctx, x + spread * 0.5, y - lift * 0.6, radius * 0.42 * fade + 3, '#b45309', 2);
    drawPixelCircle(ctx, x, y - lift, radius * 0.5 * fade + 4, '#d97706', 2);
  } else if (kind === 'tactical_nuke') {
    // COLOSSAL TACTICAL NUKE: blinding core + triple Mach shockwave + Wilson ring + towering mushroom cloud!
    if (t < 0.16) {
      ctx.globalAlpha = 1 - t / 0.16;
      drawPixelCircle(ctx, x, y, radius * (0.9 + t * 5), '#ffffff', 4);
    }

    // Triple expanding shockwave rings sweeping across the battlefield!
    if (t < 0.65) {
      const p = t / 0.65;
      ctx.globalAlpha = (1 - p) * 0.95;
      drawPixelRing(ctx, x, y, radius * (0.35 + p * 2.35), 5, '#e0f2fe', 3);
      drawPixelRing(ctx, x, y, radius * (0.25 + p * 1.9), 4, '#fde047', 3);
      drawPixelRing(ctx, x, y, radius * (0.15 + p * 1.45), 4, '#f43f5e', 3);
    }

    // Rising stem, Wilson condensation ring & colossal mushroom cap
    const grow = Math.min(1, t / 0.42);
    const fade = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;
    ctx.globalAlpha = fade;

    const stemHeight = radius * 1.65 * grow;
    const stemW = Math.max(12, radius * 0.3 * (1 - t * 0.2));

    // Massive base blast skirt
    drawPixelCircle(ctx, x - radius * 0.62, y - 3, radius * 0.36 * grow, '#475569', 4);
    drawPixelCircle(ctx, x + radius * 0.62, y - 3, radius * 0.36 * grow, '#475569', 4);
    drawPixelCircle(ctx, x - radius * 0.3, y - 4, radius * 0.3 * grow, t < 0.35 ? '#f97316' : '#64748b', 4);
    drawPixelCircle(ctx, x + radius * 0.3, y - 4, radius * 0.3 * grow, t < 0.35 ? '#f97316' : '#64748b', 4);

    // Towering stem
    ctx.fillStyle = t < 0.42 ? '#ea580c' : '#475569';
    ctx.fillRect(
      Math.round(x - stemW / 2),
      Math.round(y - stemHeight),
      Math.round(stemW),
      Math.round(stemHeight)
    );
    ctx.fillStyle = t < 0.48 ? '#fef08a' : '#94a3b8';
    ctx.fillRect(
      Math.round(x - stemW / 4),
      Math.round(y - stemHeight),
      Math.round(stemW / 2),
      Math.round(stemHeight)
    );

    // Glowing Wilson condensation ring halfway up the stem
    if (t > 0.12 && t < 0.85) {
      const ringY = y - stemHeight * 0.56;
      const ringW = radius * (0.65 + grow * 0.45);
      ctx.fillStyle = t < 0.45 ? 'rgba(254, 249, 195, 0.8)' : 'rgba(226, 232, 240, 0.55)';
      ctx.fillRect(Math.round(x - ringW), Math.round(ringY - 3), Math.round(ringW * 2), 6);
    }

    // Colossal layered mushroom cap
    const capY = y - stemHeight;
    const capR = radius * 0.68 * grow;
    const outerCol = t < 0.36 ? '#dc2626' : '#334155';
    const midCol = t < 0.44 ? '#f97316' : '#64748b';
    const hotCol = t < 0.38 ? '#fef08a' : '#cbd5e1';

    drawPixelCircle(ctx, x - capR * 0.9, capY + 4, capR * 0.72, outerCol, 4);
    drawPixelCircle(ctx, x + capR * 0.9, capY + 4, capR * 0.72, outerCol, 4);
    drawPixelCircle(ctx, x, capY - capR * 0.3, capR * 1.0, outerCol, 4);
    drawPixelCircle(ctx, x - capR * 0.5, capY - 2, capR * 0.62, midCol, 4);
    drawPixelCircle(ctx, x + capR * 0.5, capY - 2, capR * 0.62, midCol, 4);
    drawPixelCircle(ctx, x, capY - capR * 0.4, capR * 0.58, hotCol, 4);
    if (t < 0.28) {
      drawPixelCircle(ctx, x, capY - capR * 0.3, capR * 0.35, '#ffffff', 4);
    }
  } else if (kind === 'nuke') {
    // Iconic pixel-art Mushroom Cloud + double shockwave!
    if (t < 0.14) {
      ctx.globalAlpha = 1 - t / 0.14;
      drawPixelCircle(ctx, x, y, radius * (0.8 + t * 4), '#ffffff', 3);
    }

    // Dual expanding shockwave rings
    if (t < 0.6) {
      const p = t / 0.6;
      ctx.globalAlpha = (1 - p) * 0.9;
      drawPixelRing(ctx, x, y, radius * (0.3 + p * 1.7), 4, '#e879f9', 2);
      drawPixelRing(ctx, x, y, radius * (0.2 + p * 1.35), 3, '#fef08a', 2);
    }

    // Rising stem & mushroom cap
    const grow = Math.min(1, t / 0.45);
    const fade = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
    ctx.globalAlpha = fade;

    const stemHeight = radius * 1.35 * grow;
    const stemW = Math.max(6, radius * 0.26 * (1 - t * 0.25));

    // Base skirt cloud
    drawPixelCircle(ctx, x - radius * 0.4, y - 2, radius * 0.28 * grow, '#475569', 3);
    drawPixelCircle(ctx, x + radius * 0.4, y - 2, radius * 0.28 * grow, '#475569', 3);

    // Stem
    ctx.fillStyle = t < 0.4 ? '#f97316' : '#64748b';
    ctx.fillRect(
      Math.round(x - stemW / 2),
      Math.round(y - stemHeight),
      Math.round(stemW),
      Math.round(stemHeight)
    );
    ctx.fillStyle = t < 0.45 ? '#fef08a' : '#94a3b8';
    ctx.fillRect(
      Math.round(x - stemW / 4),
      Math.round(y - stemHeight),
      Math.round(stemW / 2),
      Math.round(stemHeight)
    );

    // Mushroom cap (layered pixel puffs)
    const capY = y - stemHeight;
    const capR = radius * 0.55 * grow;
    const outerCapColor = t < 0.38 ? '#ea580c' : '#475569';
    const midCapColor = t < 0.45 ? '#facc15' : '#94a3b8';
    const coreCapColor = t < 0.35 ? '#fef08a' : '#cbd5e1';

    drawPixelCircle(ctx, x - capR * 0.75, capY + 2, capR * 0.7, outerCapColor, 3);
    drawPixelCircle(ctx, x + capR * 0.75, capY + 2, capR * 0.7, outerCapColor, 3);
    drawPixelCircle(ctx, x, capY - capR * 0.25, capR * 0.9, outerCapColor, 3);
    drawPixelCircle(ctx, x - capR * 0.45, capY - 2, capR * 0.55, midCapColor, 3);
    drawPixelCircle(ctx, x + capR * 0.45, capY - 2, capR * 0.55, midCapColor, 3);
    drawPixelCircle(ctx, x, capY - capR * 0.35, capR * 0.5, coreCapColor, 3);
  } else if (kind === 'gumgum') {
    // Magenta elastic bubble pop + double ring
    const ringR = radius * (0.3 + t * 1.35);
    ctx.globalAlpha = 1 - t;
    drawPixelRing(ctx, x, y, ringR, 3, '#f472b6', 2);
    if (t < 0.45) {
      drawPixelCircle(ctx, x, y, radius * (0.65 - t * 0.9), '#ec4899', 2);
      drawPixelCircle(ctx, x, y, radius * (0.35 - t * 0.5), '#fdf2f8', 2);
    }
  } else if (kind === 'roller') {
    // Fiery shrapnel burst with silver shock ring
    if (t < 0.4) {
      ctx.globalAlpha = 1 - t / 0.4;
      drawPixelRing(ctx, x, y, radius * (0.3 + t * 1.5), 2, '#e2e8f0', 2);
    }
    const fade = 1 - t;
    ctx.globalAlpha = fade;
    drawPixelCircle(ctx, x, y - t * 10, radius * (0.65 * fade + 0.15), '#f97316', 2);
    if (t < 0.45) {
      drawPixelCircle(ctx, x, y, radius * 0.4 * (1 - t), '#fef08a', 2);
    }
  } else if (kind === 'napalm') {
    // Wide low-hugging fiery carpet blast
    const fade = 1 - t;
    ctx.globalAlpha = fade;
    const spread = radius * (0.5 + t * 1.1);
    drawPixelCircle(ctx, x - spread * 0.6, y - t * 10, radius * 0.45 * fade + 2, '#dc2626', 2);
    drawPixelCircle(ctx, x + spread * 0.6, y - t * 10, radius * 0.45 * fade + 2, '#dc2626', 2);
    drawPixelCircle(ctx, x, y - t * 14, radius * 0.6 * fade + 2, '#fb923c', 2);
    if (t < 0.4) {
      drawPixelCircle(ctx, x, y - 2, radius * 0.35, '#fef08a', 2);
    }
  } else if (kind === 'laser') {
    ctx.globalAlpha = 1 - t;
    drawPixelRing(ctx, x, y, radius * (0.3 + t * 1.4), 2, '#22d3ee', 2);
    if (t < 0.35) {
      drawPixelCircle(ctx, x, y, radius * 0.45, '#ffffff', 2);
    }
  } else if (kind === 'bunker') {
    // Underground seismic shockwave + glowing lime/orange eruption
    const shockR = radius * (0.35 + t * 1.55);
    if (t < 0.55) {
      ctx.globalAlpha = 1 - t / 0.55;
      drawPixelRing(ctx, x, y, shockR, 3, '#a3e635', 2);
    }
    const fade = 1 - t;
    ctx.globalAlpha = fade;
    drawPixelCircle(ctx, x, y - t * 18, radius * 0.55 * fade + 3, '#f97316', 2);
    drawPixelCircle(ctx, x, y - t * 6, radius * 0.38 * fade + 2, '#fef08a', 2);
  } else if (kind === 'tank_kill') {
    // Cook-off double fireball + dark smoke
    const shockR = radius * (0.4 + t * 1.3);
    if (t < 0.4) {
      ctx.globalAlpha = 1 - t / 0.4;
      drawPixelRing(ctx, x, y, shockR, 3, '#f97316', 2);
    }
    const fade = 1 - t;
    ctx.globalAlpha = fade;
    const lift = t * 24;
    drawPixelCircle(ctx, x - 6, y - lift, radius * 0.6, '#1e293b', 2);
    drawPixelCircle(ctx, x + 6, y - lift * 0.9, radius * 0.55, '#334155', 2);
    if (t < 0.6) {
      drawPixelCircle(ctx, x, y - lift * 0.3, radius * 0.65 * (1 - t), '#ef4444', 2);
      drawPixelCircle(ctx, x, y - lift * 0.3, radius * 0.4 * (1 - t), '#fef08a', 2);
    }
  }

  ctx.restore();
}
