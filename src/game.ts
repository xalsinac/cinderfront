import { sound } from './audio';
import {
  pickBanterLine,
  type BanterEvent,
  type SpeechBubble,
} from './banter';
import {
  computeAIShot,
  GRAVITY,
  MAX_WIND,
  POWER_SPEED_SCALE,
  WIND_ACCEL_SCALE,
} from './ai';
import { Camera } from './camera';
import {
  createExplosionEffect,
  renderExplosionEffect,
  spawnWeaponParticles,
  type ExplosionEffect,
} from './explosions';
import {
  drawLaserBeamVisual,
  drawProjectileVisual,
  spawnMuzzleEffect,
  spawnProjectileTrailParticle,
} from './projectileRenderer';
import {
  Terrain,
  THEME_PALETTES,
} from './terrain';
import {
  drawTankSprite,
  drawTankWreck,
  getTankMuzzlePosition,
} from './tankSprites';
import type {
  AIPersonality,
  BorderMode,
  DelayedNuke,
  FireZone,
  FloatingText,
  GameMode,
  LaserBeam,
  Particle,
  PlayerSetup,
  Projectile,
  SupplyCrate,
  Tank,
  TankWreck,
  TerrainProfile,
  TurnPhase,
  WeaponId,
  WorldTheme,
} from './types';
import { WEAPONS } from './weapons';

export interface GameCallbacks {
  onStateChange: () => void;
  onRoundOver: (winner: Tank | null, isTournamentOver: boolean) => void;
}

interface Star {
  x: number;
  y: number;
  size: number;
  alpha: number;
}

interface Cloud {
  x: number;
  y: number;
  width: number;
  height: number;
  speedFactor: number;
}

interface WindStreak {
  x: number;
  y: number;
  speedFactor: number;
  phase: number;
  freq: number;
  alpha: number;
  trail: Array<{ x: number; y: number }>;
  maxPoints: number;
}

export class GameEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  public readonly terrain = new Terrain();
  public readonly camera = new Camera();
  private readonly callbacks: GameCallbacks;

  public tanks: Tank[] = [];
  public wrecks: TankWreck[] = [];
  public crates: SupplyCrate[] = [];
  public projectiles: Projectile[] = [];
  public particles: Particle[] = [];
  public explosions: ExplosionEffect[] = [];
  public fireZones: FireZone[] = [];
  public laserBeams: LaserBeam[] = [];
  public delayedNukes: DelayedNuke[] = [];
  public floatingTexts: FloatingText[] = [];
  public speechBubbles: SpeechBubble[] = [];

  private shotOwnerId = -1;
  private shotHitEnemy = false;
  private shotHitSelf = false;
  private shotKilledEnemy = false;
  private shotWentOutOfBounds = false;
  private shotReported = true;
  private shotCountedHit = false;

  public round = 1;
  public maxRounds = 5; // 0 = infinite
  public wind = 0; // -25..25
  public currentTurnIndex = 0;
  public phase: TurnPhase = 'aiming';

  private nextProjectileId = 1;
  private nextCrateId = 1;
  private turnCounter = 0;
  private aiTimer = 0;
  private aiMoveRemaining = 0;
  private aiMoveDir: -1 | 1 = 1;
  private aiMoveStepTimer = 0;
  private aiPendingShot: {
    angle: number;
    power: number;
    weapon: WeaponId;
    targetId: number;
  } | null = null;
  private settleTimer = 0;
  private introTimer = 0;
  private hitStopTimer = 0;
  private screenFlash = 0;
  private stars: Star[] = [];
  private clouds: Cloud[] = [];
  private windStreaks: WindStreak[] = [];
  private rafId = 0;
  private lastTime = 0;
  private playersSetup: PlayerSetup[] = [];
  private theme: WorldTheme = 'highlands';
  private terrainProfile: TerrainProfile = 'random';
  public borderMode: BorderMode = 'open';
  public gameMode: GameMode = 'normal';
  public powerSpeedScale = POWER_SPEED_SCALE;

  constructor(canvas: HTMLCanvasElement, callbacks: GameCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.generateStars();
    this.generateClouds();
    this.generateWindStreaks();
    this.handleResize();
  }

  private generateStars(): void {
    this.stars = [];
    const count = Math.round((this.terrain.width / 800) * 95);
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.terrain.width,
        y: Math.random() * (this.terrain.height * 0.65),
        size: Math.random() < 0.25 ? 2 : 1,
        alpha: 0.25 + Math.random() * 0.65,
      });
    }
  }

  private generateClouds(): void {
    this.clouds = [];
    const count = Math.round((this.terrain.width / 800) * 8);
    for (let i = 0; i < count; i++) {
      this.clouds.push({
        x: Math.random() * this.terrain.width,
        y: 34 + Math.random() * (this.terrain.height * 0.28),
        width: 44 + Math.floor(Math.random() * 54),
        height: 10 + Math.floor(Math.random() * 8),
        speedFactor: 0.5 + Math.random() * 0.7,
      });
    }
  }

  private generateWindStreaks(): void {
    this.windStreaks = [];
    const count = Math.min(
      18,
      Math.max(12, Math.round((this.terrain.width / 800) * 16))
    );
    for (let i = 0; i < count; i++) {
      this.windStreaks.push({
        x: Math.random() * this.terrain.width,
        y: 22 + Math.random() * (this.terrain.height * 0.7),
        speedFactor: 0.7 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        freq: 1.2 + Math.random() * 1.2,
        alpha: 0.24 + Math.random() * 0.22,
        trail: [],
        maxPoints: 14 + Math.floor(Math.random() * 9),
      });
    }
  }

  public handleResize(): void {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera.resize(w, h);
    if (this.phase === 'aiming' && this.camera.mode === 'overview') {
      this.camera.resetOverview();
    }
  }

  public startLoop(): void {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public startMatch(
    setup: PlayerSetup[],
    theme: WorldTheme,
    borderMode: BorderMode = 'open',
    gameMode: GameMode = 'normal',
    terrainProfile: TerrainProfile = 'random',
    maxRounds = 5
  ): void {
    this.playersSetup = setup;
    this.theme = theme;
    this.borderMode = borderMode;
    this.gameMode = gameMode;
    this.terrainProfile = terrainProfile;
    this.maxRounds = maxRounds;
    this.round = 1;
    this.startRound(true);
  }

  private getWorldConfig(playerCount: number): {
    width: number;
    height: number;
    powerScale: number;
  } {
    if (playerCount <= 4) {
      return { width: 800, height: 450, powerScale: 4.3 };
    }
    if (playerCount <= 6) {
      return { width: 1200, height: 600, powerScale: 5.35 };
    }
    return { width: 1500, height: 680, powerScale: 6.1 };
  }

  public startRound(resetMatch = false): void {
    const count = this.playersSetup.length;
    const cfg = this.getWorldConfig(count);
    this.powerSpeedScale = cfg.powerScale;

    this.terrain.generate(
      this.theme,
      cfg.width,
      cfg.height,
      this.terrainProfile
    );
    this.camera.setWorldSize(this.terrain.width, this.terrain.height);
    this.generateStars();
    this.generateClouds();
    this.generateWindStreaks();

    this.projectiles = [];
    this.particles = [];
    this.explosions = [];
    this.fireZones = [];
    this.laserBeams = [];
    this.delayedNukes = [];
    this.floatingTexts = [];
    this.speechBubbles = [];
    this.wrecks = [];
    this.crates = [];
    this.turnCounter = 0;
    this.hitStopTimer = 0;
    this.aiPendingShot = null;
    this.aiMoveRemaining = 0;
    this.shotReported = true;
    this.shotCountedHit = false;
    this.screenFlash = 0;
    sound.stopWhistle();
    this.wind = Math.round((Math.random() - 0.5) * (MAX_WIND * 2));

    const prevTanks = new Map<number, Tank>();
    if (!resetMatch) {
      for (const t of this.tanks) prevTanks.set(t.id, t);
    }

    const margin = Math.round(this.terrain.width * 0.065);
    const usableWidth = this.terrain.width - margin * 2;
    const spacing = count > 1 ? usableWidth / (count - 1) : 0;

    const tankXs = this.playersSetup.map((_, idx) => {
      const jitter = count > 2 ? (Math.random() - 0.5) * 24 : 0;
      const x = Math.round(margin + idx * spacing + jitter);
      this.terrain.flattenLedge(x, 11);
      this.terrain.clearPropsNear(x, 18);
      return x;
    });
    this.terrain.syncImage();

    this.tanks = this.playersSetup.map((p, idx) => {
      const x = tankXs[idx];
      const y = this.terrain.getSurfaceY(x);
      const slopeAngle = this.terrain.getSlopeAngle(x);
      const facingRight = x < this.terrain.width / 2;
      const prev = prevTanks.get(idx);

      const isTester = this.gameMode === 'tester';
      const testerAmmo = {
        standard: WEAPONS.standard.ammo,
        heavy: 99,
        splitter: 99,
        mirv: 99,
        dirt: 99,
        gumgum: 99,
        roller: 99,
        napalm: 99,
        laser: 99,
        bunker: 99,
        nuke: 99,
        tactical_nuke: 99,
      };
      const defaultAmmo = {
        standard: WEAPONS.standard.ammo,
        heavy: WEAPONS.heavy.ammo,
        splitter: WEAPONS.splitter.ammo,
        mirv: WEAPONS.mirv.ammo,
        dirt: WEAPONS.dirt.ammo,
        gumgum: WEAPONS.gumgum.ammo,
        roller: WEAPONS.roller.ammo,
        napalm: WEAPONS.napalm.ammo,
        laser: WEAPONS.laser.ammo,
        bunker: WEAPONS.bunker.ammo,
        nuke: WEAPONS.nuke.ammo,
        tactical_nuke: WEAPONS.tactical_nuke.ammo,
      };

      return {
        id: idx,
        name: p.name,
        isAI: p.isAI,
        aiPersonality: (p.aiPersonality ?? 'gunner') as AIPersonality,
        color: p.color,
        model: p.model,
        x,
        y,
        vx: 0,
        vy: 0,
        angle: facingRight ? 45 : 135,
        power: 60,
        slopeAngle,
        recoil: 0,
        moveAnim: 0,
        moveTimer: 0,
        hp: 100,
        maxHp: 100,
        shield: prev ? prev.shield : 0,
        maxShield: 100,
        parachutes: isTester ? 99 : prev ? prev.parachutes : 1,
        jumpJets: isTester ? 99 : prev ? prev.jumpJets : 1,
        fuel: isTester ? 999 : prev ? prev.fuel : 30,
        credits: isTester ? 9999 : prev ? prev.credits : 200,
        alive: true,
        falling: false,
        jumping: false,
        ammo: isTester ? testerAmmo : prev ? { ...prev.ammo } : defaultAmmo,
        selectedWeapon: 'standard',
        score: prev ? prev.score : 0,
        roundsWon: prev ? prev.roundsWon : 0,
        damageDealt: prev ? prev.damageDealt : 0,
        shotsFired: prev ? prev.shotsFired : 0,
        shotsHit: prev ? prev.shotsHit : 0,
      };
    });

    this.currentTurnIndex = 0;
    // Start showing the entire map for 3 seconds, then smoothly zoom to the active tank!
    this.camera.mode = 'overview';
    this.camera.resetOverview(true);
    this.introTimer = 3.0;
    this.beginTurn(true);
  }

  public getActiveTank(): Tank | null {
    return this.tanks[this.currentTurnIndex] ?? null;
  }

  public focusTankById(id: number): void {
    const tank = this.tanks.find((t) => t.id === id && t.alive);
    if (!tank) return;
    this.camera.mode = 'auto';
    this.camera.focusTankTactical(tank.x, tank.y - 20);
    this.callbacks.onStateChange();
  }

  private beginTurn(isRoundStart = false): void {
    const tank = this.getActiveTank();
    if (!tank || !tank.alive) {
      this.advanceTurn();
      return;
    }

    // Ensure selected weapon still has ammo
    if (tank.ammo[tank.selectedWeapon] === 0) {
      tank.selectedWeapon = 'standard';
    }

    if (!isRoundStart && this.introTimer <= 0) {
      this.camera.focusPoint(tank.x, tank.y - 20, 1.25);
    }

    // Occasional comic taunt when starting turn
    this.sayBanter(tank, 'taunt', isRoundStart ? 0.65 : 0.45, 2.7);

    if (tank.isAI) {
      this.phase = 'ai_thinking';
      this.aiTimer = 0.65;
    } else {
      this.phase = 'aiming';
    }
    this.callbacks.onStateChange();
  }

  public setActiveAngle(angle: number): void {
    const tank = this.getActiveTank();
    if (!tank || tank.isAI || this.phase !== 'aiming') return;
    tank.angle = Math.max(0, Math.min(180, Math.round(angle)));
    this.callbacks.onStateChange();
  }

  public setActivePower(power: number): void {
    const tank = this.getActiveTank();
    if (!tank || tank.isAI || this.phase !== 'aiming') return;
    tank.power = Math.max(10, Math.min(100, Math.round(power)));
    this.callbacks.onStateChange();
  }

  public selectWeapon(weaponId: WeaponId): void {
    const tank = this.getActiveTank();
    if (!tank || tank.isAI || this.phase !== 'aiming') return;
    if (tank.ammo[weaponId] === 0) return;
    tank.selectedWeapon = weaponId;
    this.callbacks.onStateChange();
  }

  public moveActiveTank(dir: -1 | 1, allowAI = false): void {
    const tank = this.getActiveTank();
    if (!tank || !tank.alive || tank.jumping) return;
    if (!allowAI && (tank.isAI || this.phase !== 'aiming')) return;
    if (tank.fuel <= 0) return;

    const nextX = Math.max(
      12,
      Math.min(this.terrain.width - 12, tank.x + dir * 2)
    );
    if (nextX === tank.x) return;

    const nextY = this.terrain.getSurfaceY(nextX);
    // Allow climbing steeper slopes (up to 8px per 2px step)
    if (tank.y - nextY > 8) return;

    tank.x = nextX;
    tank.y = nextY;
    tank.slopeAngle = this.terrain.getSlopeAngle(nextX);
    tank.fuel = Math.max(0, tank.fuel - 1);
    tank.moveAnim += 1;
    tank.moveTimer = 0.28;
    sound.playMove();

    // Check crate pickup while moving
    this.checkTankCratePickup(tank);

    // Kick up tiny tread dirt puffs & rear exhaust smoke while moving
    const kickX = tank.x - dir * 9;
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: kickX + (Math.random() - 0.5) * 4,
        y: tank.y - 1,
        vx: -dir * (14 + Math.random() * 22),
        vy: -12 - Math.random() * 18,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        size: 2,
        color: i === 0 ? '#a8a29e' : '#785032',
        gravity: 90,
      });
    }
    if (tank.moveAnim % 2 === 0) {
      this.particles.push({
        x: tank.x - dir * 10,
        y: tank.y - 11,
        vx: -dir * 10 + (Math.random() - 0.5) * 6,
        vy: -16 - Math.random() * 10,
        life: 0.35,
        maxLife: 0.35,
        size: 2,
        color: 'rgba(148, 163, 184, 0.75)',
        gravity: -15,
      });
    }

    if (!allowAI) {
      this.camera.focusPoint(tank.x, tank.y - 20, 1.28);
    }
    this.callbacks.onStateChange();
  }

  public jumpActiveTank(): void {
    const tank = this.getActiveTank();
    if (!tank || !tank.alive || tank.isAI || this.phase !== 'aiming') return;
    if (tank.jumping || tank.jumpJets <= 0) return;

    tank.jumpJets -= 1;
    tank.jumping = true;
    tank.falling = true;

    const rad = (tank.angle * Math.PI) / 180;
    tank.vx = Math.cos(rad) * 145;
    tank.vy = -Math.max(155, Math.sin(rad) * 215);

    sound.playJumpJet();
    this.camera.addShake(3.5);

    // Thruster ignition burst beneath tank treads
    for (let i = 0; i < 14; i++) {
      this.particles.push({
        x: tank.x + (Math.random() - 0.5) * 12,
        y: tank.y - 1,
        vx: (Math.random() - 0.5) * 55,
        vy: 35 + Math.random() * 55,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.47,
        size: i % 3 === 0 ? 3 : 2,
        color: i % 3 === 0 ? '#38bdf8' : i % 2 === 0 ? '#fef08a' : '#f97316',
        gravity: 40,
        glow: true,
      });
    }

    this.callbacks.onStateChange();
  }

  public fireActiveTank(): void {
    const tank = this.getActiveTank();
    if (!tank || !tank.alive || tank.jumping) return;
    if (this.phase !== 'aiming' && this.phase !== 'ai_thinking') return;

    const weaponId = tank.selectedWeapon;
    if (tank.ammo[weaponId] === 0) return;
    if (tank.ammo[weaponId] > 0) {
      tank.ammo[weaponId] -= 1;
    }

    const rad = (tank.angle * Math.PI) / 180;
    const speed = tank.power * this.powerSpeedScale;
    const muzzle = getTankMuzzlePosition(
      tank.x,
      tank.y,
      tank.model,
      tank.angle,
      tank.slopeAngle
    );
    const muzzleX = muzzle.x;
    const muzzleY = muzzle.y;
    tank.recoil = 1;
    tank.shotsFired += 1;

    // Reset per-shot banter & accuracy telemetry
    this.shotOwnerId = tank.id;
    this.shotHitEnemy = false;
    this.shotHitSelf = false;
    this.shotKilledEnemy = false;
    this.shotWentOutOfBounds = false;
    this.shotReported = false;
    this.shotCountedHit = false;

    if (weaponId === 'nuke' || weaponId === 'tactical_nuke') {
      this.sayBanter(tank, 'nuke_fire', 1, 2.6);
    }

    if (weaponId === 'laser') {
      spawnMuzzleEffect(this.particles, muzzleX, muzzleY, rad, 'laser');
      this.fireLaser(tank, muzzleX, muzzleY, rad);
      this.phase = 'firing';
      this.callbacks.onStateChange();
      return;
    }

    this.projectiles.push({
      id: this.nextProjectileId++,
      ownerId: tank.id,
      weaponId,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(rad) * speed,
      vy: -Math.sin(rad) * speed,
      age: 0,
      hasSplit: false,
      bouncesLeft: weaponId === 'gumgum' ? 5 : undefined,
      trail: [{ x: muzzleX, y: muzzleY }],
    });

    // Weapon-specific muzzle launch FX
    spawnMuzzleEffect(this.particles, muzzleX, muzzleY, rad, weaponId);

    // Bilateral firing blast dust shooting out both sides of the tank treads!
    const dustColors = ['#d6d3d1', '#a8a29e', '#927053', '#78716c'];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const speed = 22 + Math.random() * 48;
        this.particles.push({
          x: tank.x + side * (8 + Math.random() * 5),
          y: tank.y - 1 - Math.random() * 3,
          vx: side * speed,
          vy: -6 - Math.random() * 20,
          life: 0.32 + Math.random() * 0.28,
          maxLife: 0.6,
          size: Math.random() < 0.45 ? 3 : 2,
          color: dustColors[i % dustColors.length],
          gravity: 35,
        });
      }
    }

    sound.playFire(tank.power / 100);
    sound.startWhistle();
    this.phase = 'firing';
    this.callbacks.onStateChange();
  }

  private fireLaser(
    shooter: Tank,
    startX: number,
    startY: number,
    rad: number
  ): void {
    const weapon = WEAPONS.laser;
    const dx = Math.cos(rad);
    const dy = -Math.sin(rad);
    const step = 2;
    const maxDist = this.terrain.width * 1.4;
    const maxTerrainPenetration = 95;

    let penetrated = 0;
    let endX = startX;
    let endY = startY;
    const hitTankIds = new Set<number>();

    for (let d = 0; d < maxDist; d += step) {
      const px = startX + dx * d;
      const py = startY + dy * d;
      endX = px;
      endY = py;

      if (
        px < -10 ||
        px > this.terrain.width + 10 ||
        py < -40 ||
        py > this.terrain.height + 10
      ) {
        break;
      }

      // Check tank hits along beam
      for (const t of this.tanks) {
        if (!t.alive || hitTankIds.has(t.id)) continue;
        if (t.id === shooter.id && d < 20) continue;
        if (Math.abs(px - t.x) <= 13 && Math.abs(py - (t.y - 10)) <= 11) {
          hitTankIds.add(t.id);
          this.applyDamageToTank(t, weapon.damage, shooter);
          this.explosions.push(createExplosionEffect(px, py, 'laser', 14));
          spawnWeaponParticles(this.particles, px, py, 'laser', 14);
        }
      }

      // Carve through limited mountain thickness
      if (py >= 0 && this.terrain.isSolid(px, py)) {
        if (penetrated % 4 === 0) {
          this.terrain.carveCircle(px, py, 4);
        }
        penetrated += step;
        if (penetrated >= maxTerrainPenetration) {
          this.explosions.push(createExplosionEffect(px, py, 'laser', 14));
          spawnWeaponParticles(this.particles, px, py, 'laser', 14);
          break;
        }
      }
    }

    this.terrain.syncImage();
    sound.playLaser();
    this.camera.addShake(4);
    this.laserBeams.push({
      x1: startX,
      y1: startY,
      x2: endX,
      y2: endY,
      age: 0,
      duration: 0.42,
    });
  }

  private update(dt: number): void {
    this.camera.update(dt);

    // Micro hit-stop freeze on heavy direct impacts & nukes for tactile weight
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    this.updateParticles(dt);
    this.updateExplosions(dt);
    this.updateLaserBeams(dt);
    this.updateDelayedNukes(dt);
    this.updateFireZones(dt);
    this.updateSupplyCrates(dt);
    this.updateJumpingTanks(dt);
    this.updateDamageAndWreckSmoke(dt);
    this.updateFloatingTexts(dt);
    this.updateSpeechBubbles(dt);
    this.updateClouds(dt);

    // Subtle wind ambience while playing
    if (this.phase !== 'round_over') {
      sound.updateWindAmbience(Math.abs(this.wind) / MAX_WIND);
    } else {
      sound.silenceWind();
    }

    // 3-second overview intro -> smooth zoom to active tank -> player free control
    if (this.introTimer > 0) {
      this.introTimer -= dt;
      if (this.introTimer <= 0) {
        this.introTimer = 0;
        this.camera.mode = 'auto';
        const active = this.getActiveTank();
        if (active) {
          this.camera.focusTankTactical(active.x, active.y - 20);
        }
        this.callbacks.onStateChange();
      }
    }

    if (this.screenFlash > 0) {
      this.screenFlash = Math.max(0, this.screenFlash - dt * 2.2);
    }

    for (const t of this.tanks) {
      if (t.recoil > 0) {
        t.recoil = Math.max(0, t.recoil - dt * 4.5);
      }
      if (t.moveTimer > 0) {
        t.moveTimer = Math.max(0, t.moveTimer - dt);
      }
    }

    if (this.phase === 'ai_thinking') {
      if (this.introTimer > 0) return;

      // Brief AI repositioning step before firing
      if (this.aiMoveRemaining > 0 && this.aiPendingShot) {
        this.aiMoveStepTimer -= dt;
        if (this.aiMoveStepTimer <= 0) {
          this.moveActiveTank(this.aiMoveDir, true);
          this.aiMoveRemaining -= 1;
          this.aiMoveStepTimer = 0.08;
        }
        return;
      }

      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        const tank = this.getActiveTank();
        if (tank && tank.alive) {
          if (!this.aiPendingShot) {
            const sol = computeAIShot(
              tank,
              this.tanks,
              this.terrain,
              this.wind,
              this.powerSpeedScale,
              this.crates,
              this.fireZones
            );
            this.aiPendingShot = {
              angle: sol.angle,
              power: sol.power,
              weapon: sol.weapon,
              targetId: sol.targetId,
            };
            if (sol.moveSteps && sol.moveSteps !== 0) {
              this.aiMoveDir = sol.moveSteps > 0 ? 1 : -1;
              this.aiMoveRemaining = Math.abs(sol.moveSteps);
              this.aiMoveStepTimer = 0.04;
              return;
            }
          }

          const shot = this.aiPendingShot;
          this.aiPendingShot = null;
          tank.angle = shot.angle;
          tank.power = shot.power;
          tank.selectedWeapon = shot.weapon;
          tank.aiLastTargetId = shot.targetId;
          tank.aiLastAngle = shot.angle;
          tank.aiLastPower = shot.power;
          this.fireActiveTank();
        } else {
          this.advanceTurn();
        }
      }
    } else if (this.phase === 'firing') {
      this.updateProjectiles(dt);
      if (this.projectiles.length > 0) {
        const lead = this.projectiles[0];
        sound.updateWhistle(lead.vy);
        this.camera.followProjectile(lead.x, lead.y);
      } else {
        sound.stopWhistle();
        if (this.laserBeams.length === 0 && this.delayedNukes.length === 0) {
          this.reportShotOutcomeBanter();
          this.phase = 'settling';
          this.settleTimer = 0.35;
        }
      }
    } else if (this.phase === 'settling') {
      const terrainMoved = this.terrain.stepGravity(3);
      if (terrainMoved) {
        this.terrain.syncImage();
      }
      const tanksMoved = this.updateTankSettling(dt);

      if (!terrainMoved && !tanksMoved) {
        this.settleTimer -= dt;
        if (this.settleTimer <= 0) {
          this.checkRoundEndOrAdvance();
        }
      } else {
        this.settleTimer = 0.25;
      }
    }
  }

  private updateProjectiles(dt: number): void {
    const subSteps = 4;
    const subDt = dt / subSteps;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const weapon = WEAPONS[p.weaponId];
      let removed = false;

      // Special: Roller moving along terrain surface
      if (p.rolling) {
        const dir = p.rollDir ?? 1;
        const speed = p.rollSpeed ?? 80;
        const stepX = dir * speed * dt;
        const nextX = p.x + stepX;

        if (nextX < 4 || nextX > this.terrain.width - 4) {
          this.detonateProjectile(p, weapon);
          this.projectiles.splice(i, 1);
          continue;
        }

        const curY = this.terrain.getSurfaceY(p.x);
        const nextY = this.terrain.getSurfaceY(nextX);
        const slope = nextY - curY; // positive = downhill

        p.x = nextX;
        p.y = nextY - 2;
        p.rollDist = (p.rollDist ?? 0) + Math.abs(stepX);
        p.rollSpeed = Math.max(
          0,
          Math.min(185, speed + slope * 18 - 22 * dt)
        );

        // Check tank hit while rolling
        let hitTank = false;
        for (const t of this.tanks) {
          if (!t.alive) continue;
          if (Math.abs(p.x - t.x) <= 13 && Math.abs(p.y - (t.y - 8)) <= 12) {
            hitTank = true;
            break;
          }
        }

        // Stop if hitting a steep uphill wall, valley bottom, max distance, or tank
        if (
          hitTank ||
          slope < -6 ||
          p.rollSpeed <= 12 ||
          p.rollDist >= 210
        ) {
          this.detonateProjectile(p, weapon);
          this.projectiles.splice(i, 1);
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 14) p.trail.shift();
        spawnProjectileTrailParticle(this.particles, p);
        continue;
      }

      // Special: Bunker Buster drilling underground
      if (p.burrowing) {
        const speed = Math.max(1, Math.hypot(p.vx, p.vy));
        const drillSpeed = 145;
        const dx = (p.vx / speed) * drillSpeed * dt;
        const dy = (p.vy / speed) * drillSpeed * dt;
        p.x += dx;
        p.y += dy;
        const dist = Math.hypot(dx, dy);
        p.burrowLeft = (p.burrowLeft ?? 115) - dist;

        this.terrain.carveCircle(p.x, p.y, 3.5);
        this.terrain.syncImage();

        // Drilling sparks
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: -dx * 2 + (Math.random() - 0.5) * 40,
          vy: -dy * 2 - 20,
          life: 0.25,
          maxLife: 0.25,
          size: 2,
          color: Math.random() < 0.5 ? '#a3e635' : '#92400e',
          gravity: 160,
        });

        let hitTank = false;
        for (const t of this.tanks) {
          if (!t.alive) continue;
          if (Math.abs(p.x - t.x) <= 12 && Math.abs(p.y - (t.y - 10)) <= 10) {
            hitTank = true;
            break;
          }
        }

        const outOfBounds =
          p.x < 0 ||
          p.x >= this.terrain.width ||
          p.y >= this.terrain.height - 2;
        const exitedToAir =
          (p.burrowLeft ?? 0) < 91 && !this.terrain.isSolid(p.x, p.y);

        if (hitTank || outOfBounds || exitedToAir || (p.burrowLeft ?? 0) <= 0) {
          this.detonateProjectile(p, weapon);
          this.projectiles.splice(i, 1);
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 22) p.trail.shift();
        continue;
      }

      for (let s = 0; s < subSteps; s++) {
        p.age += subDt;
        p.vx += this.wind * WIND_ACCEL_SCALE * subDt;
        p.vy += GRAVITY * subDt;
        p.x += p.vx * subDt;
        p.y += p.vy * subDt;

        // Splitter weapon splits near apex
        if (
          p.weaponId === 'splitter' &&
          !p.hasSplit &&
          p.age > 0.2 &&
          p.vy >= 0
        ) {
          p.hasSplit = true;
          sound.playSplit();
          const offsets = [-34, 34];
          for (const dvx of offsets) {
            this.projectiles.push({
              id: this.nextProjectileId++,
              ownerId: p.ownerId,
              weaponId: 'splitter',
              x: p.x,
              y: p.y,
              vx: p.vx + dvx,
              vy: p.vy - 12,
              age: p.age,
              hasSplit: true,
              trail: [{ x: p.x, y: p.y }],
            });
          }
        }

        // MIRV weapon splits higher up in the arc and drops 7 bombs!
        if (
          p.weaponId === 'mirv' &&
          !p.hasSplit &&
          p.age > 0.22 &&
          p.vy >= -65
        ) {
          p.hasSplit = true;
          sound.playSplit();
          const offsets = [-78, -52, -26, 26, 52, 78];
          for (const dvx of offsets) {
            this.projectiles.push({
              id: this.nextProjectileId++,
              ownerId: p.ownerId,
              weaponId: 'mirv',
              x: p.x,
              y: p.y,
              vx: p.vx + dvx,
              vy: p.vy - 18,
              age: p.age,
              hasSplit: true,
              trail: [{ x: p.x, y: p.y }],
            });
          }
        }

        // Napalm airbursts at a certain height above terrain while descending
        if (
          p.weaponId === 'napalm' &&
          !p.isNapalmDrop &&
          p.age > 0.25 &&
          p.vy > 15 &&
          p.y >= 0 &&
          this.terrain.isSolid(p.x, p.y + 38)
        ) {
          this.triggerNapalmAirburst(p);
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        // Horizontal border handling
        if (p.x < 0 || p.x >= this.terrain.width) {
          if (this.borderMode === 'bounce' || p.weaponId === 'gumgum') {
            if (p.x < 0) {
              p.x = 0;
              p.vx = Math.abs(p.vx) * 0.85;
            } else {
              p.x = this.terrain.width - 1;
              p.vx = -Math.abs(p.vx) * 0.85;
            }
            if (p.weaponId === 'gumgum') {
              p.bouncesLeft = (p.bouncesLeft ?? 1) - 1;
              sound.playBounce();
              if (p.bouncesLeft < 0) {
                this.detonateProjectile(p, weapon);
                this.projectiles.splice(i, 1);
                removed = true;
                break;
              }
            }
          } else if (this.borderMode === 'wrap') {
            p.x =
              p.x < 0 ? p.x + this.terrain.width : p.x - this.terrain.width;
            p.trail = [{ x: p.x, y: p.y }];
          } else {
            this.shotWentOutOfBounds = true;
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }

        // Bottom out-of-bounds
        if (p.y > this.terrain.height + 10) {
          this.shotWentOutOfBounds = true;
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }

        // Check supply crate pickup by projectile
        for (let ci = this.crates.length - 1; ci >= 0; ci--) {
          const crate = this.crates[ci];
          if (Math.hypot(p.x - crate.x, p.y - (crate.y - 6)) <= 14) {
            const owner = this.tanks.find((t) => t.id === p.ownerId);
            if (owner) {
              this.grantCrateReward(owner, crate);
            }
            this.crates.splice(ci, 1);
            break;
          }
        }

        // Check tank direct hit (skip owner for the first 0.15s)
        let hitTank = false;
        for (const t of this.tanks) {
          if (!t.alive) continue;
          if (t.id === p.ownerId && p.age < 0.15) continue;
          if (Math.abs(p.x - t.x) <= 12 && Math.abs(p.y - (t.y - 10)) <= 10) {
            hitTank = true;
            break;
          }
        }

        const hitTerrain = p.y >= 0 && this.terrain.isSolid(p.x, p.y);

        if (hitTank || hitTerrain) {
          // Napalm main shell hitting directly still bursts into fire droplets
          if (p.weaponId === 'napalm' && !p.isNapalmDrop) {
            this.triggerNapalmAirburst(p);
            this.projectiles.splice(i, 1);
            removed = true;
            break;
          }

          // GumGum bounces off terrain up to 5 times (explodes immediately on tank!)
          if (
            !hitTank &&
            p.weaponId === 'gumgum' &&
            (p.bouncesLeft ?? 0) > 0
          ) {
            const normal = this.getTerrainNormal(p.x, p.y);
            const dot = p.vx * normal.nx + p.vy * normal.ny;
            p.vx = (p.vx - 2 * dot * normal.nx) * 0.78;
            p.vy = (p.vy - 2 * dot * normal.ny) * 0.78;
            p.x += normal.nx * 3.5;
            p.y += normal.ny * 3.5;
            p.bouncesLeft = (p.bouncesLeft ?? 1) - 1;
            sound.playBounce();
            for (let k = 0; k < 5; k++) {
              this.particles.push({
                x: p.x,
                y: p.y,
                vx: normal.nx * 35 + (Math.random() - 0.5) * 45,
                vy: normal.ny * 35 + (Math.random() - 0.5) * 45,
                life: 0.25,
                maxLife: 0.25,
                size: 2,
                color: '#f472b6',
                gravity: 60,
              });
            }
            break;
          }

          // Roller starts rolling downhill upon hitting terrain
          if (!hitTank && p.weaponId === 'roller') {
            const leftY = this.terrain.getSurfaceY(p.x - 3);
            const rightY = this.terrain.getSurfaceY(p.x + 3);
            let dir: -1 | 1 = p.vx >= 0 ? 1 : -1;
            if (rightY > leftY + 1) dir = 1;
            else if (leftY > rightY + 1) dir = -1;
            p.rolling = true;
            p.rollDir = dir;
            p.rollSpeed = Math.max(
              58,
              Math.min(135, Math.hypot(p.vx, p.vy) * 0.42)
            );
            p.rollDist = 0;
            p.y = this.terrain.getSurfaceY(p.x) - 2;
            break;
          }

          // Bunker Buster drills deep underground upon hitting terrain
          if (!hitTank && p.weaponId === 'bunker') {
            p.burrowing = true;
            p.burrowLeft = 115;
            sound.playDrill();
            break;
          }

          this.detonateProjectile(p, weapon);
          this.projectiles.splice(i, 1);
          removed = true;
          break;
        }
      }

      if (!removed) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 18) {
          p.trail.shift();
        }
        spawnProjectileTrailParticle(this.particles, p);
      }
    }
  }

  private getTerrainNormal(x: number, y: number): { nx: number; ny: number } {
    let gx = 0;
    let gy = 0;
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (this.terrain.isSolid(x + dx, y + dy)) {
          gx -= dx;
          gy -= dy;
        }
      }
    }
    const len = Math.hypot(gx, gy);
    if (len < 0.001) return { nx: 0, ny: -1 };
    return { nx: gx / len, ny: gy / len };
  }

  private triggerNapalmAirburst(p: Projectile): void {
    sound.playNapalm();
    this.explosions.push(createExplosionEffect(p.x, p.y, 'napalm', 18));
    spawnWeaponParticles(this.particles, p.x, p.y, 'napalm', 18);

    const dropCount = 7;
    for (let k = 0; k < dropCount; k++) {
      const spread = (k - (dropCount - 1) / 2) * 26 + (Math.random() - 0.5) * 12;
      this.projectiles.push({
        id: this.nextProjectileId++,
        ownerId: p.ownerId,
        weaponId: 'napalm',
        x: p.x,
        y: p.y,
        vx: p.vx * 0.35 + spread,
        vy: Math.max(15, p.vy * 0.3) - Math.random() * 25,
        age: 0.2,
        hasSplit: true,
        isNapalmDrop: true,
        trail: [{ x: p.x, y: p.y }],
      });
    }
  }

  private detonateProjectile(
    p: Projectile,
    weapon: (typeof WEAPONS)[WeaponId]
  ): void {
    // MiniNuke & Tactical Nuke: intense blinding flash followed by massive detonation!
    if (p.weaponId === 'nuke' || p.weaponId === 'tactical_nuke') {
      sound.playNukeFlash();
      this.delayedNukes.push({
        x: p.x,
        y: p.y,
        ownerId: p.ownerId,
        weaponId: p.weaponId,
        age: 0,
        duration: p.weaponId === 'tactical_nuke' ? 0.65 : 0.45,
      });
      return;
    }

    // Napalm droplet landing -> creates persistent 1-turn fire zone (no stacking!)
    if (p.weaponId === 'napalm' && p.isNapalmDrop) {
      this.terrain.carveCircle(p.x, p.y, 4);
      this.terrain.syncImage();
      this.explosions.push(createExplosionEffect(p.x, p.y, 'napalm', 12));
      spawnWeaponParticles(this.particles, p.x, p.y, 'napalm', 10);

      const hasNearbyFire = this.fireZones.some(
        (fz) => Math.abs(fz.x - p.x) < 16
      );
      if (!hasNearbyFire) {
        const aliveCount = Math.max(
          1,
          this.tanks.filter((t) => t.alive).length
        );
        this.fireZones.push({
          x: p.x,
          y: this.terrain.getSurfaceY(p.x),
          radius: 16,
          turnsLeft: aliveCount,
          ownerId: p.ownerId,
          flickerPhase: Math.random() * Math.PI * 2,
        });
      }

      const owner = this.tanks.find((o) => o.id === p.ownerId);
      for (const t of this.tanks) {
        if (!t.alive) continue;
        if (Math.hypot(t.x - p.x, t.y - 8 - p.y) <= 20) {
          this.applyDamageToTank(t, 5, owner);
        }
      }
      return;
    }

    if (weapon.dirtRadius) {
      this.terrain.addCircle(p.x, p.y, weapon.dirtRadius);
      this.terrain.syncImage();
      sound.playDirt();
      this.explosions.push(
        createExplosionEffect(p.x, p.y, 'dirt', weapon.dirtRadius)
      );
      spawnWeaponParticles(this.particles, p.x, p.y, 'dirt', weapon.dirtRadius);
      return;
    }

    this.executeBlast(
      p.x,
      p.y,
      p.ownerId,
      p.weaponId,
      weapon.craterRadius,
      weapon.blastRadius,
      weapon.damage
    );
  }

  private executeBlast(
    x: number,
    y: number,
    ownerId: number,
    weaponId: WeaponId,
    craterRadius: number,
    blastRadius: number,
    maxDamage: number
  ): void {
    this.terrain.carveCircle(x, y, craterRadius);
    this.terrain.syncImage();

    const intensity =
      weaponId === 'tactical_nuke' ? 2.2 : craterRadius / 20;
    sound.playExplosion(intensity);
    this.camera.addShake(
      weaponId === 'tactical_nuke'
        ? 24
        : Math.min(18, craterRadius * 0.32)
    );

    if (weaponId === 'tactical_nuke') {
      // Shockwave clears props far beyond the crater
      this.terrain.clearPropsNear(x, blastRadius);
    }

    if (weaponId === 'heavy' || weaponId === 'bunker') {
      this.screenFlash = 0.25;
    }

    if (weaponId === 'nuke' || weaponId === 'tactical_nuke') {
      this.hitStopTimer = 0.05;
    }

    this.explosions.push(createExplosionEffect(x, y, weaponId, craterRadius));
    spawnWeaponParticles(this.particles, x, y, weaponId, craterRadius);

    const owner = this.tanks.find((o) => o.id === ownerId);
    if (owner && owner.isAI && owner.id === this.shotOwnerId) {
      owner.aiLastImpactX = x;
    }

    for (const t of this.tanks) {
      if (!t.alive) continue;
      const dist = Math.hypot(t.x - x, t.y - 8 - y);
      if (dist <= blastRadius) {
        const falloff = 1 - dist / (blastRadius + 4);
        const rawDmg = Math.max(4, Math.round(maxDamage * falloff));
        this.applyDamageToTank(t, rawDmg, owner);
      }
    }
  }

  private applyDamageToTank(
    t: Tank,
    rawDmg: number,
    owner?: Tank
  ): void {
    if (!t.alive) return;
    let remainingDmg = rawDmg;
    if (t.shield > 0) {
      const absorbed = Math.min(t.shield, remainingDmg);
      t.shield -= absorbed;
      remainingDmg -= absorbed;
    }

    if (remainingDmg > 0) {
      t.hp = Math.max(0, t.hp - remainingDmg);
    }

    if (rawDmg >= 25) {
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.04);
    }

    if (owner && t.id !== owner.id) {
      owner.credits += rawDmg * 2;
      owner.damageDealt += rawDmg;
      if (owner.id === this.shotOwnerId) {
        this.shotHitEnemy = true;
        if (!this.shotCountedHit) {
          this.shotCountedHit = true;
          owner.shotsHit += 1;
        }
      }
    } else if (owner && t.id === owner.id && owner.id === this.shotOwnerId) {
      this.shotHitSelf = true;
    }

    this.floatingTexts.push({
      x: t.x,
      y: t.y - 24,
      vy: -24,
      text: remainingDmg > 0 ? `-${remainingDmg}` : 'ESCUDO',
      color: remainingDmg > 0 ? '#f87171' : '#38bdf8',
      life: 1.1,
      maxLife: 1.1,
    });

    if (t.hp <= 0) {
      this.destroyTank(t, owner);
    } else if (owner && t.id !== owner.id) {
      this.sayBanter(t, 'got_hit', 0.72, 2.7);
    }
  }

  private destroyTank(t: Tank, owner?: Tank, hazardLabel?: string): void {
    if (!t.alive) return;
    t.hp = 0;
    t.alive = false;
    this.wrecks.push({
      x: t.x,
      y: Math.min(this.terrain.height - 6, t.y),
      vy: 0,
      color: t.color,
      model: t.model,
      slopeAngle: t.slopeAngle,
      facingLeft: t.angle > 90,
      smokeTimer: 0,
    });
    this.sayBanter(t, 'eliminated', 1, 3.2, false);
    if (owner && t.id !== owner.id) {
      owner.score += 1;
      owner.credits += 150;
      if (owner.id === this.shotOwnerId) {
        this.shotKilledEnemy = true;
      }
    }
    if (hazardLabel) {
      sound.playSplash();
      this.floatingTexts.push({
        x: t.x,
        y: t.y - 26,
        vy: -26,
        text: hazardLabel,
        color: this.theme === 'volcanic' ? '#fb923c' : '#38bdf8',
        life: 1.3,
        maxLife: 1.3,
      });
    } else {
      sound.playExplosion(1.4);
    }
    this.camera.addShake(11);
    this.explosions.push(
      createExplosionEffect(t.x, t.y - 8, 'tank_kill', 26)
    );
    spawnWeaponParticles(
      this.particles,
      t.x,
      t.y - 8,
      'tank_kill',
      26,
      t.color
    );
  }

  private updateTankSettling(dt: number): boolean {
    let anyFalling = false;
    const hazardY = this.terrain.height - 9;

    for (const t of this.tanks) {
      if (!t.alive) continue;
      const groundY = this.terrain.getSurfaceY(t.x);
      if (t.y < groundY) {
        t.falling = true;
        const hasChute = t.parachutes > 0 && groundY - t.y > 6;
        const maxFallSpeed = hasChute ? 42 : 180;
        t.vy = Math.min(maxFallSpeed, t.vy + GRAVITY * 0.75 * dt);
        t.y = Math.min(groundY, t.y + t.vy * dt);
        anyFalling = true;
      } else {
        if (t.falling) {
          if (t.parachutes > 0 && t.vy >= 38) {
            t.parachutes -= 1;
            this.floatingTexts.push({
              x: t.x,
              y: t.y - 16,
              vy: -18,
              text: 'PARACAÍDAS',
              color: '#a7f3d0',
              life: 0.9,
              maxLife: 0.9,
            });
          } else if (t.vy > 95) {
            const fallDmg = Math.round((t.vy - 95) * 0.14);
            if (fallDmg > 0) {
              t.hp = Math.max(0, t.hp - fallDmg);
              this.floatingTexts.push({
                x: t.x,
                y: t.y - 16,
                vy: -22,
                text: `-${fallDmg}`,
                color: '#fb923c',
                life: 0.9,
                maxLife: 0.9,
              });
              if (t.hp <= 0) {
                this.destroyTank(t);
                continue;
              }
            }
          }
        }
        t.y = groundY;
        t.vy = 0;
        t.falling = false;
        t.slopeAngle = this.terrain.getSlopeAngle(t.x);
      }

      // Check bottom liquid hazard (water / quicksand / lava)
      if (t.alive && t.y >= hazardY) {
        const label =
          this.theme === 'volcanic'
            ? '¡LAVA!'
            : this.theme === 'desert'
              ? '¡ARENA!'
              : '¡AL AGUA!';
        this.destroyTank(t, undefined, label);
      }
    }
    return anyFalling;
  }

  private finishRound(winner: Tank | null): void {
    this.phase = 'round_over';
    sound.stopWhistle();
    sound.silenceWind();
    if (winner) {
      winner.credits += 250;
      winner.roundsWon += 1;
    }
    const isTournamentOver =
      this.maxRounds > 0 && this.round >= this.maxRounds;
    this.camera.resetOverview();
    this.callbacks.onStateChange();
    this.callbacks.onRoundOver(winner, isTournamentOver);
  }

  private checkRoundEndOrAdvance(): void {
    const aliveTanks = this.tanks.filter((t) => t.alive);
    if (aliveTanks.length <= 1) {
      this.finishRound(aliveTanks[0] ?? null);
      return;
    }

    // Slightly shift wind each turn
    this.wind = Math.max(
      -MAX_WIND,
      Math.min(MAX_WIND, this.wind + Math.round((Math.random() - 0.5) * 12))
    );
    this.advanceTurn();
  }

  private advanceTurn(): void {
    this.tickFireZonesOnTurn();
    const aliveAfterFire = this.tanks.filter((t) => t.alive);
    if (aliveAfterFire.length <= 1) {
      this.finishRound(aliveAfterFire[0] ?? null);
      return;
    }

    this.turnCounter += 1;
    if (this.turnCounter % 3 === 0 && this.crates.length < 2) {
      this.spawnSupplyCrate();
    }

    const total = this.tanks.length;
    for (let i = 1; i <= total; i++) {
      const idx = (this.currentTurnIndex + i) % total;
      if (this.tanks[idx].alive) {
        this.currentTurnIndex = idx;
        this.beginTurn();
        return;
      }
    }
  }

  private tickFireZonesOnTurn(): void {
    // Each tank takes burn damage at most once per turn (no overlapping fire stacking)
    const burnedTankIds = new Set<number>();
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      const owner = this.tanks.find((o) => o.id === fz.ownerId);
      for (const t of this.tanks) {
        if (!t.alive || burnedTankIds.has(t.id)) continue;
        if (Math.hypot(t.x - fz.x, t.y - fz.y) <= fz.radius + 8) {
          burnedTankIds.add(t.id);
          this.applyDamageToTank(t, 12, owner);
        }
      }
      fz.turnsLeft -= 1;
      if (fz.turnsLeft <= 0) {
        this.fireZones.splice(i, 1);
      }
    }
  }

  private spawnSupplyCrate(): void {
    const x = Math.round(
      60 + Math.random() * Math.max(80, this.terrain.width - 120)
    );
    const roll = Math.random();
    let kind: SupplyCrate['kind'] = 'weapon';
    let weaponId: WeaponId | undefined;
    let label = '';

    if (roll < 0.52) {
      const rarePool: WeaponId[] = [
        'mirv',
        'laser',
        'bunker',
        'napalm',
        'gumgum',
        'roller',
        'nuke',
      ];
      weaponId = rarePool[Math.floor(Math.random() * rarePool.length)];
      label = `+1 ${WEAPONS[weaponId].shortName.toUpperCase()}!`;
    } else if (roll < 0.72) {
      kind = 'shield';
      label = '+35 ESCUDO!';
    } else if (roll < 0.86) {
      kind = 'jumpjet';
      label = '+1 SALTO!';
    } else {
      kind = 'fuel';
      label = '+40 COMB!';
    }

    this.crates.push({
      id: this.nextCrateId++,
      x,
      y: 20,
      vy: 32,
      falling: true,
      kind,
      weaponId,
      label,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  private updateSupplyCrates(dt: number): void {
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      c.bobPhase += dt * 4.5;
      const groundY = this.terrain.getSurfaceY(c.x);
      if (c.y < groundY) {
        c.falling = true;
        c.y = Math.min(groundY, c.y + c.vy * dt);
        c.x = Math.max(
          16,
          Math.min(this.terrain.width - 16, c.x + this.wind * 0.25 * dt)
        );
      } else {
        c.falling = false;
        c.y = groundY;
      }

      if (c.y >= this.terrain.height - 9) {
        this.crates.splice(i, 1);
        continue;
      }

      // Check pickup by nearby alive tank
      for (const t of this.tanks) {
        if (!t.alive) continue;
        if (Math.hypot(t.x - c.x, t.y - c.y) <= 18) {
          this.grantCrateReward(t, c);
          this.crates.splice(i, 1);
          break;
        }
      }
    }
  }

  private checkTankCratePickup(tank: Tank): void {
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      if (!c.falling && Math.hypot(tank.x - c.x, tank.y - c.y) <= 18) {
        this.grantCrateReward(tank, c);
        this.crates.splice(i, 1);
      }
    }
  }

  private grantCrateReward(tank: Tank, crate: SupplyCrate): void {
    if (crate.kind === 'weapon' && crate.weaponId) {
      tank.ammo[crate.weaponId] = Math.min(99, tank.ammo[crate.weaponId] + 1);
    } else if (crate.kind === 'shield') {
      tank.shield = Math.min(tank.maxShield, tank.shield + 35);
    } else if (crate.kind === 'jumpjet') {
      tank.jumpJets += 1;
    } else {
      tank.fuel += 40;
    }

    sound.playPickup();
    this.floatingTexts.push({
      x: tank.x,
      y: tank.y - 30,
      vy: -22,
      text: crate.label,
      color: '#fde047',
      life: 1.5,
      maxLife: 1.5,
    });
    this.callbacks.onStateChange();
  }

  private updateJumpingTanks(dt: number): void {
    const subSteps = 4;
    const subDt = dt / subSteps;
    const hazardY = this.terrain.height - 9;

    for (const t of this.tanks) {
      if (!t.alive || !t.jumping) continue;

      let landed = false;
      for (let s = 0; s < subSteps; s++) {
        t.vy += GRAVITY * subDt;
        const nextX = Math.max(
          12,
          Math.min(this.terrain.width - 12, t.x + t.vx * subDt)
        );
        const nextY = t.y + t.vy * subDt;

        // If moving sideways into a cliff wall, bounce gently off X and keep rising/falling
        const hitsWall =
          t.vy < 40 && nextY > 0 && this.terrain.isSolid(nextX, nextY - 4);
        if (!hitsWall) {
          t.x = nextX;
        } else {
          t.vx *= -0.15;
        }
        t.y = nextY;

        // Check landing when descending or hitting surface
        const surfaceY = this.terrain.getSurfaceY(t.x);
        if (t.vy >= 0 && t.y >= surfaceY) {
          t.y = surfaceY;
          t.vx = 0;
          t.vy = 0;
          t.jumping = false;
          t.falling = false;
          t.slopeAngle = this.terrain.getSlopeAngle(t.x);
          landed = true;
          break;
        }
      }

      // Rocket thruster exhaust sparks while rising
      if (!landed && t.vy < 60 && Math.random() < 0.85) {
        this.particles.push({
          x: t.x + (Math.random() - 0.5) * 8,
          y: t.y - 1,
          vx: (Math.random() - 0.5) * 28,
          vy: 35 + Math.random() * 45,
          life: 0.22 + Math.random() * 0.16,
          maxLife: 0.38,
          size: Math.random() < 0.4 ? 3 : 2,
          color: Math.random() < 0.35 ? '#38bdf8' : '#fb923c',
          gravity: 50,
          glow: true,
        });
      }

      this.camera.focusPoint(t.x, t.y - 20, 1.25);

      if (landed) {
        // Cushioned thruster dust puffs (zero fall damage!)
        for (let i = 0; i < 8; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          this.particles.push({
            x: t.x + side * (5 + Math.random() * 6),
            y: t.y - 1,
            vx: side * (16 + Math.random() * 28),
            vy: -10 - Math.random() * 16,
            life: 0.28 + Math.random() * 0.18,
            maxLife: 0.46,
            size: 2,
            color: '#d6d3d1',
            gravity: 60,
          });
        }

        this.checkTankCratePickup(t);

        if (t.alive && t.y >= hazardY) {
          const label =
            this.theme === 'volcanic'
              ? '¡LAVA!'
              : this.theme === 'desert'
                ? '¡ARENA!'
                : '¡AL AGUA!';
          this.destroyTank(t, undefined, label);
          this.checkRoundEndOrAdvance();
        }
        this.callbacks.onStateChange();
      }
    }
  }

  private updateDamageAndWreckSmoke(dt: number): void {
    // Smoke & sparks rising from critically damaged tanks (< 35 HP)
    for (const t of this.tanks) {
      if (!t.alive || t.hp >= 35) continue;
      if (Math.random() < dt * 8.5) {
        const spark = Math.random() < 0.25;
        this.particles.push({
          x: t.x + (Math.random() - 0.5) * 10,
          y: t.y - 11,
          vx: this.wind * 0.45 + (Math.random() - 0.5) * 14,
          vy: spark ? -28 - Math.random() * 18 : -16 - Math.random() * 16,
          life: spark ? 0.35 : 0.75 + Math.random() * 0.35,
          maxLife: spark ? 0.35 : 1.1,
          size: spark ? 2 : 3,
          color: spark ? '#fb923c' : '#334155',
          gravity: spark ? 90 : -14,
          glow: spark,
        });
      }
    }

    // Gravity, grounding & thin grey smoke wisps for destroyed wrecks
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i];
      const groundY = this.terrain.getSurfaceY(w.x);
      if (w.y < groundY) {
        w.vy = Math.min(200, w.vy + GRAVITY * 0.8 * dt);
        w.y = Math.min(groundY, w.y + w.vy * dt);
      } else {
        w.y = groundY;
        w.vy = 0;
        w.slopeAngle = this.terrain.getSlopeAngle(w.x);
      }

      if (w.y >= this.terrain.height - 9) {
        this.wrecks.splice(i, 1);
        continue;
      }

      w.smokeTimer -= dt;
      if (w.smokeTimer <= 0) {
        w.smokeTimer = 0.24 + Math.random() * 0.16;
        this.particles.push({
          x: w.x + (Math.random() - 0.5) * 8,
          y: w.y - 8,
          vx: this.wind * 0.5 + (Math.random() - 0.5) * 8,
          vy: -14 - Math.random() * 10,
          life: 0.9 + Math.random() * 0.4,
          maxLife: 1.3,
          size: 3,
          color: '#475569',
          gravity: -8,
        });
      }
    }
  }

  private updateLaserBeams(dt: number): void {
    for (let i = this.laserBeams.length - 1; i >= 0; i--) {
      this.laserBeams[i].age += dt;
      if (this.laserBeams[i].age >= this.laserBeams[i].duration) {
        this.laserBeams.splice(i, 1);
      }
    }
  }

  private updateDelayedNukes(dt: number): void {
    for (let i = this.delayedNukes.length - 1; i >= 0; i--) {
      const dn = this.delayedNukes[i];
      dn.age += dt;
      // Intense blinding light ramp during the 0.5s buildup!
      this.screenFlash = Math.min(1, 0.45 + (dn.age / dn.duration) * 0.65);

      if (dn.age >= dn.duration) {
        this.delayedNukes.splice(i, 1);
        const def = WEAPONS[dn.weaponId];
        this.screenFlash = dn.weaponId === 'tactical_nuke' ? 1.25 : 0.95;
        this.executeBlast(
          dn.x,
          dn.y,
          dn.ownerId,
          dn.weaponId,
          def.craterRadius,
          def.blastRadius,
          def.damage
        );
      }
    }
  }

  private updateFireZones(dt: number): void {
    for (const fz of this.fireZones) {
      fz.flickerPhase += dt * 14;
      fz.y = this.terrain.getSurfaceY(fz.x);
      if (Math.random() < 0.25) {
        this.particles.push({
          x: fz.x + (Math.random() - 0.5) * fz.radius * 1.4,
          y: fz.y - 2,
          vx: this.wind * 0.4 + (Math.random() - 0.5) * 12,
          vy: -18 - Math.random() * 22,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          size: 2,
          color: Math.random() < 0.6 ? '#fb923c' : '#475569',
          gravity: -15,
          glow: true,
        });
      }
    }
  }

  private updateExplosions(dt: number): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const fx = this.explosions[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        this.explosions.splice(i, 1);
      }
    }
  }

  private updateClouds(dt: number): void {
    const baseDrift = this.wind === 0 ? 4 : this.wind * 0.75;
    for (const c of this.clouds) {
      c.x += baseDrift * c.speedFactor * dt;
      if (c.x > this.terrain.width + c.width) c.x = -c.width;
      if (c.x < -c.width) c.x = this.terrain.width + c.width;
    }

    if (this.wind === 0) {
      for (const ws of this.windStreaks) {
        if (ws.trail.length > 0) {
          ws.trail.shift();
        }
      }
    } else {
      const absWind = Math.abs(this.wind);
      for (const ws of this.windStreaks) {
        const vx = this.wind * 7.2 * ws.speedFactor;
        const vy = Math.sin(ws.phase) * (8 + absWind * 0.45);
        ws.x += vx * dt;
        ws.y += vy * dt;
        ws.phase += ws.freq * dt;

        if (
          ws.x < -60 ||
          ws.x > this.terrain.width + 60 ||
          ws.y < -30 ||
          ws.y > this.terrain.height * 0.85
        ) {
          ws.x = this.wind > 0 ? -20 : this.terrain.width + 20;
          ws.y = 22 + Math.random() * (this.terrain.height * 0.7);
          ws.phase = Math.random() * Math.PI * 2;
          ws.trail = [];
          continue;
        }

        const last = ws.trail[ws.trail.length - 1];
        if (!last) {
          ws.trail.push({ x: ws.x, y: ws.y });
        } else {
          const dx = ws.x - last.x;
          const dy = ws.y - last.y;
          if (dx * dx + dy * dy >= 16) {
            ws.trail.push({ x: ws.x, y: ws.y });
            if (ws.trail.length > ws.maxPoints) {
              ws.trail.shift();
            }
          }
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private sayBanter(
    tank: Tank,
    event: BanterEvent,
    chance = 1,
    duration = 2.9,
    followTank = true
  ): void {
    if (Math.random() > chance) return;
    // Replace any existing bubble for this tank
    this.speechBubbles = this.speechBubbles.filter((b) => b.tankId !== tank.id);
    this.speechBubbles.push({
      tankId: tank.id,
      x: tank.x,
      y: tank.y - 34,
      color: tank.color,
      text: pickBanterLine(event),
      age: 0,
      duration,
      followTank,
    });
  }

  private reportShotOutcomeBanter(): void {
    if (this.shotReported) return;
    this.shotReported = true;
    const shooter = this.tanks.find((t) => t.id === this.shotOwnerId);
    if (!shooter || !shooter.alive) return;

    if (this.shotKilledEnemy) {
      this.sayBanter(shooter, 'kill', 0.95, 3.0);
    } else if (this.shotHitSelf && !this.shotHitEnemy) {
      this.sayBanter(shooter, 'self_hit', 0.95, 3.0);
    } else if (this.shotHitEnemy) {
      this.sayBanter(shooter, 'hit_enemy', 0.78, 2.8);
    } else if (this.shotWentOutOfBounds) {
      this.sayBanter(shooter, 'out_of_bounds', 0.95, 3.0);
    } else {
      this.sayBanter(shooter, 'miss', 0.78, 2.7);
    }
  }

  private updateSpeechBubbles(dt: number): void {
    for (let i = this.speechBubbles.length - 1; i >= 0; i--) {
      const b = this.speechBubbles[i];
      b.age += dt;
      if (b.age >= b.duration) {
        this.speechBubbles.splice(i, 1);
        continue;
      }
      if (b.followTank) {
        const tank = this.tanks.find((t) => t.id === b.tankId);
        if (tank && tank.alive) {
          b.x = tank.x;
          b.y = tank.y - 34;
        }
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const vw = this.camera.viewportWidth;
    const vh = this.camera.viewportHeight;
    const palette = THEME_PALETTES[this.theme];

    // Sky gradient in screen space
    const skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
    skyGrad.addColorStop(0, palette.skyTop);
    skyGrad.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    this.camera.applyTransform(ctx);

    // Pixel stars
    for (const s of this.stars) {
      ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }

    const nowMs = performance.now();

    // Detailed biome-specific pixel celestial body (moon / sun)
    this.drawCelestialBody(ctx, nowMs);

    // Wind-drifting pixel clouds
    ctx.fillStyle = palette.cloudColor;
    for (const c of this.clouds) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      ctx.fillRect(cx, cy, c.width, c.height);
      ctx.fillRect(cx + 8, cy - 4, c.width - 16, 4);
      ctx.fillRect(cx + 14, cy + c.height, c.width - 28, 3);
    }

    // Subtle distant parallax mountains
    this.drawDistantMountains(
      ctx,
      palette.mountainFar,
      0.45,
      Math.round(this.terrain.height * 0.56)
    );
    this.drawDistantMountains(
      ctx,
      palette.mountainMid,
      0.75,
      Math.round(this.terrain.height * 0.65)
    );

    // World border frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, this.terrain.width, this.terrain.height);

    // Destructible pixel terrain + surface biome props
    ctx.drawImage(this.terrain.canvas, 0, 0);
    this.terrain.drawProps(ctx);

    // Persistent Napalm fire zones
    this.drawFireZones(ctx);

    // Aesthetic animated wind lines in the air
    this.drawWindStreaks(ctx);

    // Destroyed tank wrecks (behind active tanks)
    for (const wreck of this.wrecks) {
      drawTankWreck(ctx, wreck);
    }

    // Parachute Supply Crates (Air Drops)
    this.drawSupplyCrates(ctx, nowMs);

    // Aiming trajectory hint for active human player
    const active = this.getActiveTank();
    if (active && active.alive && !active.isAI && this.phase === 'aiming') {
      this.drawAimPreview(ctx, active);
    }

    // Tanks
    for (const tank of this.tanks) {
      if (tank.alive) {
        this.drawTank(ctx, tank, active?.id === tank.id);
      }
    }

    // Bespoke animated pixel-art projectiles & custom trails for all 12 weapons
    for (const p of this.projectiles) {
      drawProjectileVisual(ctx, p, nowMs);
    }

    // Multi-stage weapon-specific pixel explosions
    for (const fx of this.explosions) {
      renderExplosionEffect(ctx, fx);
    }

    // Upgraded multi-layer sci-fi Laser beams
    for (const lb of this.laserBeams) {
      drawLaserBeamVisual(ctx, lb, nowMs);
    }

    // Delayed Nuke blinding singularity orb
    for (const dn of this.delayedNukes) {
      const p = dn.age / dn.duration;
      const isTactical = dn.weaponId === 'tactical_nuke';
      const orbR = (isTactical ? 12 : 8) + p * (isTactical ? 58 : 34);
      ctx.save();
      ctx.fillStyle = isTactical
        ? 'rgba(255, 255, 255, 0.98)'
        : 'rgba(255, 255, 240, 0.95)';
      ctx.beginPath();
      ctx.arc(dn.x, dn.y, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isTactical
        ? 'rgba(56, 189, 248, 0.9)'
        : 'rgba(253, 224, 71, 0.8)';
      ctx.lineWidth = isTactical ? 5 : 3;
      ctx.beginPath();
      ctx.arc(dn.x, dn.y, orbR * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // Floating damage numbers
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;

    // Bottom liquid hazard strip (water / quicksand / lava)
    this.terrain.drawBottomHazard(ctx, nowMs);

    ctx.restore();

    // Comic-book speech bubbles in crisp screen space
    this.drawSpeechBubbles(ctx, vw, vh);

    // Brief screen flash for heavy/bunker or blinding 0.5s white-hot flash for Nuke
    if (this.screenFlash > 0) {
      const isBlinding = this.delayedNukes.length > 0 || this.screenFlash > 0.7;
      ctx.fillStyle = isBlinding
        ? `rgba(255, 255, 248, ${Math.min(0.94, this.screenFlash * 0.94)})`
        : `rgba(255, 250, 220, ${this.screenFlash * 0.5})`;
      ctx.fillRect(0, 0, vw, vh);
    }
  }

  private drawSpeechBubbles(
    ctx: CanvasRenderingContext2D,
    vw: number,
    vh: number
  ): void {
    if (this.speechBubbles.length === 0) return;

    ctx.save();
    ctx.font = '700 12px "Space Grotesk", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    for (const b of this.speechBubbles) {
      // Convert world anchor to screen coordinates
      const pt = this.camera.worldToScreen(b.x, b.y);
      const anchorX = pt.x;
      const anchorY = pt.y;

      // Pop-in scale & smooth fade-out
      const pop = Math.min(1, b.age / 0.14);
      const scale =
        pop < 1 ? 0.65 + Math.sin(pop * Math.PI * 0.65) * 0.42 : 1;
      const fadeOut =
        b.age > b.duration - 0.45
          ? Math.max(0, (b.duration - b.age) / 0.45)
          : 1;

      const padX = 11;
      const dotW = 10;
      const textW = ctx.measureText(b.text).width;
      const boxW = Math.min(270, textW + padX * 2 + dotW);
      const boxH = 28;
      const radius = 8;

      // Keep bubble inside screen & away from top/bottom HUDs
      let bx = anchorX - boxW / 2;
      bx = Math.max(14, Math.min(vw - boxW - 14, bx));
      let by = anchorY - boxH - 12;
      by = Math.max(76, Math.min(vh - 155 - boxH, by));

      const tailX = Math.max(bx + 12, Math.min(bx + boxW - 12, anchorX));

      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.translate(bx + boxW / 2, by + boxH / 2);
      ctx.scale(scale, scale);
      ctx.translate(-(bx + boxW / 2), -(by + boxH / 2));

      // Hard comic drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      this.roundRectPath(ctx, bx + 3, by + 3, boxW, boxH, radius);
      ctx.fill();

      // Comic bubble fill
      ctx.fillStyle = '#fffdf5';
      this.roundRectPath(ctx, bx, by, boxW, boxH, radius);
      ctx.fill();

      // Thick comic ink border
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Comic pointer tail pointing down toward the tank
      ctx.beginPath();
      ctx.moveTo(tailX - 5, by + boxH - 1);
      ctx.lineTo(tailX, by + boxH + 8);
      ctx.lineTo(tailX + 5, by + boxH - 1);
      ctx.closePath();
      ctx.fillStyle = '#fffdf5';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Cover seam line inside bubble
      ctx.fillStyle = '#fffdf5';
      ctx.fillRect(tailX - 4, by + boxH - 3, 8, 3);

      // Tank color accent dot
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(bx + padX + 3, by + boxH / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Comic text
      ctx.fillStyle = '#0f172a';
      ctx.fillText(b.text, bx + padX + dotW, by + boxH / 2 + 0.5);

      ctx.restore();
    }

    ctx.restore();
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private drawFireZones(ctx: CanvasRenderingContext2D): void {
    for (const fz of this.fireZones) {
      const count = 7;
      for (let i = 0; i < count; i++) {
        const offsetX = (i - (count - 1) / 2) * (fz.radius * 0.34);
        const fx = Math.round(fz.x + offsetX);
        const fy = this.terrain.getSurfaceY(fx);
        const wave = Math.sin(fz.flickerPhase + i * 1.7);
        const h = Math.max(4, Math.round(8 + wave * 4));

        // Outer red/orange flame
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(fx - 2, fy - h, 4, h);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(fx - 1, fy - Math.round(h * 0.75), 3, Math.round(h * 0.75));
        // Bright yellow core
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(fx - 1, fy - Math.max(2, Math.round(h * 0.4)), 2, Math.max(2, Math.round(h * 0.4)));
      }
    }
  }

  private fillPixelCircle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    color: string,
    pixelSize = 2
  ): void {
    ctx.fillStyle = color;
    const r = radius;
    const rSq = r * r;
    for (let dy = -r; dy <= r; dy += pixelSize) {
      const sy = dy + pixelSize * 0.5;
      const dxMaxSq = rSq - sy * sy;
      if (dxMaxSq < 0) continue;
      const halfSpan = Math.floor(Math.sqrt(dxMaxSq) / pixelSize) * pixelSize;
      if (halfSpan < 0) continue;
      ctx.fillRect(
        Math.round(cx - halfSpan),
        Math.round(cy + dy),
        halfSpan * 2 + pixelSize,
        pixelSize
      );
    }
  }

  private drawCelestialBody(ctx: CanvasRenderingContext2D, nowMs: number): void {
    const cx = Math.round(this.terrain.width * 0.84);
    const cy = 62;
    const t = nowMs * 0.001;

    ctx.save();
    if (this.theme === 'desert') {
      // Warm circular radial glow
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 52);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.34)');
      glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.16)');
      glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fill();

      // Subtle slowly rotating pixel rays
      const rayAngleBase = t * 0.16;
      for (let i = 0; i < 8; i++) {
        const angle = rayAngleBase + (i * Math.PI) / 4;
        const isLong = i % 2 === 0;
        const maxDist = isLong ? 30 : 25;
        ctx.fillStyle = isLong ? 'rgba(253, 224, 71, 0.36)' : 'rgba(251, 146, 60, 0.28)';
        for (let d = 19; d <= maxDist; d += 3) {
          const rx = Math.round((cx + Math.cos(angle) * d) / 2) * 2;
          const ry = Math.round((cy + Math.sin(angle) * d) / 2) * 2;
          ctx.fillRect(rx - 1, ry - 1, 2, 2);
        }
      }

      // Crisp pixel-stepped sun disc
      this.fillPixelCircle(ctx, cx, cy, 15, '#f97316', 2);
      this.fillPixelCircle(ctx, cx, cy, 13, '#facc15', 2);
      this.fillPixelCircle(ctx, cx, cy, 9, '#fef08a', 2);
      this.fillPixelCircle(ctx, cx - 2, cy - 2, 5, '#fef9c3', 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 5, cy - 5, 4, 2);
      ctx.fillRect(cx - 5, cy - 3, 2, 2);
    } else if (this.theme === 'highlands') {
      // Soft silver-blue circular glow
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 44);
      glow.addColorStop(0, 'rgba(226, 232, 240, 0.26)');
      glow.addColorStop(0.5, 'rgba(148, 163, 184, 0.1)');
      glow.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();

      // Moon disc with shaded bottom-right crescent
      this.fillPixelCircle(ctx, cx, cy, 14, '#cbd5e1', 2);
      // Light face offset top-left clipped to radius 14
      ctx.fillStyle = '#f1f5f9';
      for (let dy = -14; dy <= 14; dy += 2) {
        const sy = dy + 1;
        for (let dx = -14; dx <= 14; dx += 2) {
          const sx = dx + 1;
          if (sx * sx + sy * sy > 14 * 14) continue;
          const distFromShadow = (sx - 4) * (sx - 4) + (sy - 3) * (sy - 3);
          if (distFromShadow > 11 * 11 || sx < -1 || sy < -3) {
            ctx.fillRect(cx + dx, cy + dy, 2, 2);
          }
        }
      }
      // Subtle bright top-left highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 8, cy - 8, 4, 2);
      ctx.fillRect(cx - 10, cy - 6, 2, 4);

      // 4 crisp pixel craters
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 6, cy - 2, 4, 4);
      ctx.fillRect(cx + 2, cy - 6, 4, 2);
      ctx.fillRect(cx + 2, cy + 4, 4, 4);
      ctx.fillRect(cx - 4, cy + 6, 2, 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 4, cy, 2, 2);
      ctx.fillRect(cx + 4, cy + 6, 2, 2);
    } else if (this.theme === 'arctic') {
      // Pale cyan-white radial glow
      const pulse = 0.85 + Math.sin(t * 1.4) * 0.15;
      const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 48);
      glow.addColorStop(0, `rgba(224, 242, 254, ${(0.34 * pulse).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(125, 211, 252, ${(0.12 * pulse).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.fill();

      // Thin shimmering ice halo ring (parhelion)
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.28 + Math.sin(t * 1.8) * 0.08).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.stroke();

      // Cardinal ice-dog glints
      ctx.fillStyle = `rgba(224, 242, 254, ${(0.5 + Math.sin(t * 2.2) * 0.25).toFixed(3)})`;
      ctx.fillRect(cx - 28, cy - 1, 4, 2);
      ctx.fillRect(cx + 24, cy - 1, 4, 2);
      ctx.fillRect(cx - 1, cy - 28, 2, 4);
      ctx.fillRect(cx - 1, cy + 24, 2, 4);

      // Icy white-blue pixel disc
      this.fillPixelCircle(ctx, cx, cy, 13, '#7dd3fc', 2);
      this.fillPixelCircle(ctx, cx, cy, 11, '#bae6fd', 2);
      this.fillPixelCircle(ctx, cx, cy, 8, '#e0f2fe', 2);
      this.fillPixelCircle(ctx, cx - 2, cy - 2, 4, '#ffffff', 2);
    } else {
      // Volcanic: blood eclipse sun
      const pulse = 0.9 + Math.sin(t * 2.4) * 0.1;
      const glow = ctx.createRadialGradient(cx, cy, 9, cx, cy, 50);
      glow.addColorStop(0, `rgba(249, 115, 22, ${(0.38 * pulse).toFixed(3)})`);
      glow.addColorStop(0.45, `rgba(185, 28, 28, ${(0.18 * pulse).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 50, 0, Math.PI * 2);
      ctx.fill();

      // Pulsing ember corona ring
      ctx.strokeStyle = `rgba(251, 146, 60, ${(0.32 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 17 + Math.sin(t * 2.4) * 1.4, 0, Math.PI * 2);
      ctx.stroke();

      // Dark scorched crimson pixel disc
      this.fillPixelCircle(ctx, cx, cy, 14, '#ef4444', 2);
      this.fillPixelCircle(ctx, cx, cy, 12, '#991b1b', 2);
      this.fillPixelCircle(ctx, cx, cy, 9, '#450a0a', 2);
      // Faint fiery inner eclipse rim glint
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(cx - 10, cy - 8, 2, 2);
      ctx.fillRect(cx - 12, cy - 6, 2, 4);
      ctx.fillRect(cx + 8, cy + 6, 2, 2);
      ctx.fillRect(cx + 10, cy + 2, 2, 4);
    }
    ctx.restore();
  }

  private drawWindStreaks(ctx: CanvasRenderingContext2D): void {
    const absWind = Math.abs(this.wind);
    const hasTrails = this.windStreaks.some((ws) => ws.trail.length >= 2);
    if (absWind < 1 && !hasTrails) return;

    const strength = Math.min(1, absWind / MAX_WIND);
    const activeCount =
      absWind < 1
        ? this.windStreaks.length
        : Math.max(5, Math.round(this.windStreaks.length * (0.35 + strength * 0.65)));

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < activeCount; i++) {
      const ws = this.windStreaks[i];
      const pts = ws.trail;
      const n = pts.length;
      if (n < 3) continue;

      const peakAlpha = Math.min(0.48, ws.alpha * (0.75 + strength * 0.65));

      for (let k = 1; k < n - 1; k++) {
        const p0 = pts[k - 1];
        const p1 = pts[k];
        const p2 = pts[k + 1];

        const mx0 = (p0.x + p1.x) * 0.5;
        const my0 = (p0.y + p1.y) * 0.5;
        const mx1 = (p1.x + p2.x) * 0.5;
        const my1 = (p1.y + p2.y) * 0.5;

        // Smooth fade: 0 at tail (t=0) -> peak near front (t=0.7) -> 0 at tip (t=1)
        const t = k / (n - 1);
        const fade = t < 0.7 ? t / 0.7 : (1 - t) / 0.3;
        const segAlpha = peakAlpha * Math.max(0, Math.min(1, fade));
        if (segAlpha < 0.015) continue;

        // Smooth width taper: 0.6px -> 1.6px -> 0.8px
        const width =
          t < 0.7
            ? 0.6 + (t / 0.7) * 1.0
            : 1.6 - ((t - 0.7) / 0.3) * 0.8;

        ctx.strokeStyle =
          t > 0.55
            ? `rgba(255, 255, 255, ${segAlpha.toFixed(3)})`
            : `rgba(226, 232, 240, ${segAlpha.toFixed(3)})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(mx0, my0);
        ctx.quadraticCurveTo(p1.x, p1.y, mx1, my1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawDistantMountains(
    ctx: CanvasRenderingContext2D,
    color: string,
    freq: number,
    baseY: number
  ): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, this.terrain.height);
    for (let x = 0; x <= this.terrain.width; x += 16) {
      const y =
        baseY +
        Math.sin(x * 0.012 * freq) * 42 +
        Math.cos(x * 0.029 * freq) * 24;
      ctx.lineTo(x, Math.round(y));
    }
    ctx.lineTo(this.terrain.width, this.terrain.height);
    ctx.closePath();
    ctx.fill();
  }

  private drawSupplyCrates(
    ctx: CanvasRenderingContext2D,
    nowMs: number
  ): void {
    for (const c of this.crates) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);

      // Pulsing golden beacon glow when landed
      if (!c.falling) {
        const pulse = 0.25 + (Math.sin(nowMs * 0.008 + c.bobPhase) * 0.5 + 0.5) * 0.3;
        ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx, cy - 5, 11, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Parachute canopy while drifting down
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.78)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 22);
        ctx.lineTo(cx - 3, cy - 9);
        ctx.moveTo(cx + 8, cy - 22);
        ctx.lineTo(cx + 3, cy - 9);
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cx - 9, cy - 26, 18, 5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(cx - 3, cy - 26, 6, 5);
      }

      // Armored supply crate box
      ctx.fillStyle = '#13171d';
      ctx.fillRect(cx - 6, cy - 10, 12, 10);
      ctx.fillStyle =
        c.kind === 'shield'
          ? '#0284c7'
          : c.kind === 'fuel'
            ? '#ea580c'
            : '#b45309';
      ctx.fillRect(cx - 5, cy - 9, 10, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx - 5, cy - 6, 10, 2);
      ctx.fillRect(cx - 1, cy - 9, 2, 8);
    }
  }

  private drawTank(
    ctx: CanvasRenderingContext2D,
    tank: Tank,
    isActive: boolean
  ): void {
    const x = Math.round(tank.x);
    const y = Math.round(tank.y);

    // Parachute when falling
    if (tank.falling && tank.parachutes > 0) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 30);
      ctx.lineTo(x - 3, y - 16);
      ctx.moveTo(x + 10, y - 30);
      ctx.lineTo(x + 3, y - 16);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 11, y - 35, 22, 5);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x - 4, y - 35, 8, 5);
    }

    // Metal Slug-inspired pixel art tank sprite + articulated barrel (tilted flush with slope!)
    const moveBobY =
      tank.moveTimer > 0 ? (tank.moveAnim % 2 === 0 ? -1 : 0) : 0;
    drawTankSprite(
      ctx,
      tank.model,
      tank.color,
      x,
      y + moveBobY,
      tank.angle,
      tank.recoil,
      tank.slopeAngle
    );

    // Energy shield dome
    if (tank.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y - 8, 17, Math.PI, 0);
      ctx.stroke();
    }

    // Active player clear tactical targeting indicator (corner brackets + big chevron + name pill)
    if (
      isActive &&
      (this.phase === 'aiming' || this.phase === 'ai_thinking')
    ) {
      const now = performance.now();
      const pulse = Math.sin(now * 0.008) * 1.6;
      const alpha = 0.72 + (Math.sin(now * 0.008) * 0.5 + 0.5) * 0.28;
      const left = Math.round(x - 18 - pulse);
      const right = Math.round(x + 18 + pulse);
      const top = Math.round(y - 25 - pulse);
      const bottom = Math.round(y + 3 + pulse * 0.4);
      const arm = 5;

      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      // Top-left bracket
      ctx.moveTo(left, top + arm);
      ctx.lineTo(left, top);
      ctx.lineTo(left + arm, top);
      // Top-right bracket
      ctx.moveTo(right - arm, top);
      ctx.lineTo(right, top);
      ctx.lineTo(right, top + arm);
      // Bottom-left bracket
      ctx.moveTo(left, bottom - arm);
      ctx.lineTo(left, bottom);
      ctx.lineTo(left + arm, bottom);
      // Bottom-right bracket
      ctx.moveTo(right - arm, bottom);
      ctx.lineTo(right, bottom);
      ctx.lineTo(right, bottom - arm);
      ctx.stroke();

      // Larger bouncing golden chevron above tank
      const bob = Math.round(Math.sin(now * 0.008) * 2.2);
      const chevY = y - 38 + bob;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 4, chevY - 1, 8, 2);
      ctx.fillRect(x - 3, chevY + 1, 6, 2);
      ctx.fillRect(x - 2, chevY + 3, 4, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x - 3, chevY, 6, 1.5);
      ctx.fillRect(x - 2, chevY + 1.5, 4, 1.5);
      ctx.fillRect(x - 1, chevY + 3, 2, 1.5);

      // Tiny crisp name pill above chevron
      ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = tank.name;
      const tw = ctx.measureText(label).width;
      const pw = tw + 8;
      const ph = 11;
      const px = Math.round(x - pw / 2);
      const py = Math.round(chevY - ph - 3);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = tank.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, pw, ph);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(label, x, py + ph / 2 + 0.5);
      ctx.restore();
    }

    // Mini Shield Bar
    const barW = 24;
    if (tank.shield > 0) {
      const shieldRatio = tank.shield / tank.maxShield;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(x - barW / 2 - 1, y - 30, barW + 2, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x - barW / 2, y - 29, Math.round(barW * shieldRatio), 1);
    }

    // Mini HP Bar
    const hpRatio = tank.hp / tank.maxHp;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(x - barW / 2 - 1, y - 26, barW + 2, 3);
    ctx.fillStyle =
      hpRatio > 0.5 ? '#4ade80' : hpRatio > 0.25 ? '#facc15' : '#ef4444';
    ctx.fillRect(x - barW / 2, y - 25, Math.round(barW * hpRatio), 1);
  }

  private drawAimPreview(ctx: CanvasRenderingContext2D, tank: Tank): void {
    const rad = (tank.angle * Math.PI) / 180;
    const muzzle = getTankMuzzlePosition(
      tank.x,
      tank.y,
      tank.model,
      tank.angle,
      tank.slopeAngle
    );

    if (tank.selectedWeapon === 'laser') {
      const dx = Math.cos(rad);
      const dy = -Math.sin(rad);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.7)';
      for (let d = 6; d <= 90; d += 8) {
        ctx.fillRect(Math.round(muzzle.x + dx * d), Math.round(muzzle.y + dy * d), 2, 2);
      }
      return;
    }

    const speed = tank.power * this.powerSpeedScale;
    let px = muzzle.x;
    let py = muzzle.y;
    let vx = Math.cos(rad) * speed;
    let vy = -Math.sin(rad) * speed;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    const dt = 0.04;
    for (let i = 0; i < 9; i++) {
      vy += GRAVITY * dt;
      px += vx * dt;
      py += vy * dt;
      if (i % 2 === 0) {
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
    }
  }
}
