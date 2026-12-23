import type {
  AIPersonality,
  FireZone,
  SupplyCrate,
  Tank,
  WeaponId,
} from './types';
import type { Terrain } from './terrain';
import { getTankMuzzlePosition } from './tankSprites';

export const GRAVITY = 210; // world px/s^2
export const WIND_ACCEL_SCALE = 0.65;
export const POWER_SPEED_SCALE = 4.3; // base for 800px map
export const MAX_WIND = 25;

export interface AIPersonalityConfig {
  label: string;
  angleJitter: number;
  powerJitter: number;
  fineStep: boolean;
  specialChance: number;
}

export const AI_PERSONALITY_ORDER: AIPersonality[] = [
  'rookie',
  'gunner',
  'sniper',
  'chaotic',
];

export const AI_PERSONALITIES: Record<AIPersonality, AIPersonalityConfig> = {
  rookie: {
    label: 'Novato',
    angleJitter: 10,
    powerJitter: 12,
    fineStep: false,
    specialChance: 0.2,
  },
  gunner: {
    label: 'Artillero',
    angleJitter: 4.5,
    powerJitter: 5.5,
    fineStep: true,
    specialChance: 0.45,
  },
  sniper: {
    label: 'Francotirador',
    angleJitter: 1.8,
    powerJitter: 2.2,
    fineStep: true,
    specialChance: 0.6,
  },
  chaotic: {
    label: 'Caótico',
    angleJitter: 6.5,
    powerJitter: 7.5,
    fineStep: false,
    specialChance: 0.85,
  },
};

export interface AISolution {
  angle: number;
  power: number;
  weapon: WeaponId;
  targetId: number;
  moveSteps?: number;
}

function checkLaserLineOfSight(
  shooter: Tank,
  target: Tank,
  terrain: Terrain
): { angle: number; terrainThickness: number } | null {
  const dx = target.x - shooter.x;
  const dy = target.y - 10 - (shooter.y - 10);
  const dist = Math.hypot(dx, dy);
  if (dist < 24) return null;

  const angleRad = Math.atan2(-dy, dx);
  const angleDeg = Math.round((angleRad * 180) / Math.PI);
  if (angleDeg < 0 || angleDeg > 180) return null;

  const muzzle = getTankMuzzlePosition(
    shooter.x,
    shooter.y,
    shooter.model,
    angleDeg,
    shooter.slopeAngle
  );
  const ux = Math.cos(angleRad);
  const uy = -Math.sin(angleRad);

  let solidThickness = 0;
  for (let d = 6; d < dist - 8; d += 3) {
    const px = muzzle.x + ux * d;
    const py = muzzle.y + uy * d;
    if (py >= 0 && terrain.isSolid(px, py)) {
      solidThickness += 3;
      if (solidThickness >= 92) return null;
    }
  }
  return { angle: angleDeg, terrainThickness: solidThickness };
}

function pickAIMoveSteps(
  shooter: Tank,
  crates: SupplyCrate[],
  fireZones: FireZone[]
): number {
  if (shooter.fuel <= 2) return 0;

  // Dodge active Napalm fire zone first
  for (const fz of fireZones) {
    if (Math.abs(shooter.x - fz.x) <= fz.radius + 10) {
      return shooter.x >= fz.x ? 4 : -4;
    }
  }

  // Move toward a nearby landed crate
  for (const c of crates) {
    if (c.falling) continue;
    const dx = c.x - shooter.x;
    if (Math.abs(dx) <= 45 && Math.abs(dx) > 10) {
      const steps = Math.min(4, Math.max(1, Math.round(Math.abs(dx) / 2)));
      return dx > 0 ? steps : -steps;
    }
  }

  return 0;
}

export function computeAIShot(
  shooter: Tank,
  tanks: Tank[],
  terrain: Terrain,
  wind: number,
  powerSpeedScale = POWER_SPEED_SCALE,
  crates: SupplyCrate[] = [],
  fireZones: FireZone[] = []
): AISolution {
  const enemies = tanks.filter((t) => t.alive && t.id !== shooter.id);
  if (enemies.length === 0) {
    return { angle: 45, power: 60, weapon: 'standard', targetId: -1 };
  }

  const profile =
    AI_PERSONALITIES[shooter.aiPersonality] ?? AI_PERSONALITIES.gunner;
  const moveSteps = pickAIMoveSteps(shooter, crates, fireZones);

  // Pick target (snipers prefer low-HP or reachable targets; others nearest)
  let target = enemies[0];
  let bestScore = Infinity;
  for (const e of enemies) {
    const d = Math.hypot(e.x - shooter.x, e.y - shooter.y);
    const score =
      shooter.aiPersonality === 'sniper'
        ? d * 0.6 + e.hp * 4
        : shooter.aiPersonality === 'chaotic'
          ? Math.random() * 1000
          : d;
    if (score < bestScore) {
      bestScore = score;
      target = e;
    }
  }

  const facingRight = target.x >= shooter.x;

  // Check laser shot opportunity first if terrain blocks line of sight (<90px rock)
  const laserLOS = checkLaserLineOfSight(shooter, target, terrain);
  if (
    laserLOS &&
    shooter.ammo.laser > 0 &&
    ((laserLOS.terrainThickness > 8 &&
      (shooter.aiPersonality === 'sniper' ||
        shooter.aiPersonality === 'gunner')) ||
      (shooter.aiPersonality === 'chaotic' && Math.random() < 0.3))
  ) {
    const jitter =
      shooter.aiPersonality === 'sniper'
        ? (Math.random() - 0.5) * 2
        : (Math.random() - 0.5) * 4;
    return {
      angle: Math.max(0, Math.min(180, Math.round(laserLOS.angle + jitter))),
      power: 80,
      weapon: 'laser',
      targetId: target.id,
      moveSteps,
    };
  }

  // Coarse grid search over candidate trajectories
  let angleMin = facingRight ? 18 : 98;
  let angleMax = facingRight ? 82 : 162;
  let powerMin = 25;
  let powerMax = 98;
  let angleStep = 5;
  let powerStep = 5;

  // Shot learning: refine search around previous shot if shooting at the same target
  const hasHistory =
    profile.fineStep &&
    shooter.aiLastTargetId === target.id &&
    shooter.aiLastAngle !== undefined &&
    shooter.aiLastPower !== undefined &&
    shooter.aiLastImpactX !== undefined;

  if (hasHistory) {
    angleMin = Math.max(facingRight ? 8 : 92, shooter.aiLastAngle! - 12);
    angleMax = Math.min(facingRight ? 88 : 172, shooter.aiLastAngle! + 12);
    powerMin = Math.max(15, shooter.aiLastPower! - 16);
    powerMax = Math.min(100, shooter.aiLastPower! + 16);
    angleStep = 2;
    powerStep = 2;
  }

  let bestAngle = facingRight ? 45 : 135;
  let bestPower = 60;
  let minError = Infinity;
  let blockedByHill = false;

  const evaluateGrid = (
    aMin: number,
    aMax: number,
    aStep: number,
    pMin: number,
    pMax: number,
    pStep: number
  ) => {
    for (let angle = aMin; angle <= aMax; angle += aStep) {
      const rad = (angle * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);

      for (let power = pMin; power <= pMax; power += pStep) {
        const speed = power * powerSpeedScale;
        const muzzle = getTankMuzzlePosition(
          shooter.x,
          shooter.y,
          shooter.model,
          angle,
          shooter.slopeAngle
        );
        let px = muzzle.x;
        let py = muzzle.y;
        let vx = cosA * speed;
        let vy = -sinA * speed;

        const dt = 0.04;
        let closestToTarget = Infinity;
        let hitEarly = false;

        for (let step = 0; step < 230; step++) {
          vx += wind * WIND_ACCEL_SCALE * dt;
          vy += GRAVITY * dt;
          px += vx * dt;
          py += vy * dt;

          if (px < 0 || px >= terrain.width || py >= terrain.height) break;

          const dist = Math.hypot(px - target.x, py - (target.y - 10));
          if (dist < closestToTarget) closestToTarget = dist;

          if (py >= 0 && terrain.isSolid(px, py)) {
            if (Math.abs(px - target.x) > 45 && step < 50) {
              hitEarly = true;
            }
            break;
          }
          if (dist < 10) break;
        }

        if (closestToTarget < minError) {
          minError = closestToTarget;
          bestAngle = angle;
          bestPower = power;
          blockedByHill = hitEarly;
        }
      }
    }
  };

  evaluateGrid(angleMin, angleMax, angleStep, powerMin, powerMax, powerStep);

  // If refined search still missed badly, fall back to full coarse search
  if (hasHistory && minError > 42) {
    evaluateGrid(
      facingRight ? 18 : 98,
      facingRight ? 82 : 162,
      5,
      25,
      98,
      5
    );
  }

  // Personality jitter
  const angleNoise = (Math.random() - 0.5) * profile.angleJitter * 2;
  const powerNoise = (Math.random() - 0.5) * profile.powerJitter * 2;

  const finalAngle = Math.max(
    5,
    Math.min(175, Math.round(bestAngle + angleNoise))
  );
  const finalPower = Math.max(
    15,
    Math.min(100, Math.round(bestPower + powerNoise))
  );

  // Tactical selection across all 12 weapons
  let weapon: WeaponId = 'standard';
  if (Math.random() < profile.specialChance) {
    const candidates: WeaponId[] = [];

    const targetLower = target.y > shooter.y + 18;
    if (targetLower && shooter.ammo.roller > 0) {
      candidates.push('roller');
    }

    if (blockedByHill && shooter.ammo.bunker > 0) {
      candidates.push('bunker');
    }

    if (shooter.aiPersonality === 'chaotic') {
      if (shooter.ammo.gumgum > 0) candidates.push('gumgum');
      if (shooter.ammo.roller > 0) candidates.push('roller');
      if (shooter.ammo.napalm > 0) candidates.push('napalm');
      if (shooter.ammo.mirv > 0) candidates.push('mirv');
      if (shooter.ammo.nuke > 0 && Math.random() < 0.25) candidates.push('nuke');
      if (shooter.ammo.splitter > 0) candidates.push('splitter');
    } else if (shooter.aiPersonality === 'sniper') {
      if (minError < 28 && shooter.ammo.heavy > 0) candidates.push('heavy');
      if (minError < 28 && shooter.ammo.bunker > 0) candidates.push('bunker');
      if (minError < 35 && shooter.ammo.mirv > 0) candidates.push('mirv');
      if (minError < 22 && shooter.ammo.nuke > 0 && target.hp > 55) {
        candidates.push('nuke');
      }
    } else if (minError < 45) {
      if (shooter.ammo.heavy > 0) candidates.push('heavy');
      if (shooter.ammo.splitter > 0) candidates.push('splitter');
      if (shooter.ammo.napalm > 0) candidates.push('napalm');
      if (shooter.ammo.mirv > 0) candidates.push('mirv');
      if (shooter.ammo.gumgum > 0) candidates.push('gumgum');
    }

    if (candidates.length > 0) {
      weapon = candidates[Math.floor(Math.random() * candidates.length)];
    }
  }

  return {
    angle: finalAngle,
    power: finalPower,
    weapon,
    targetId: target.id,
    moveSteps,
  };
}
