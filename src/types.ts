export type WorldTheme = 'highlands' | 'desert' | 'arctic' | 'volcanic';

export type TerrainProfile = 'random' | 'alpine' | 'peaks' | 'mesas' | 'hills';

export type BorderMode = 'open' | 'bounce' | 'wrap';

export type GameMode = 'normal' | 'tester';

export type AIPersonality = 'rookie' | 'gunner' | 'sniper' | 'chaotic';

export type TankModelId = 'slug' | 'goliath' | 'viper' | 'walker';

export type WeaponId =
  | 'standard'
  | 'heavy'
  | 'splitter'
  | 'mirv'
  | 'dirt'
  | 'gumgum'
  | 'roller'
  | 'napalm'
  | 'laser'
  | 'bunker'
  | 'nuke'
  | 'tactical_nuke';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  description: string;
  damage: number;
  blastRadius: number;
  craterRadius: number;
  dirtRadius?: number;
  splitCount?: number;
  ammo: number; // -1 = infinite
  color: string;
  trailColor: string;
}

export interface PlayerSetup {
  name: string;
  isAI: boolean;
  aiPersonality?: AIPersonality;
  color: string;
  model: TankModelId;
}

export interface Tank {
  id: number;
  name: string;
  isAI: boolean;
  aiPersonality: AIPersonality;
  color: string;
  model: TankModelId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number; // 0..180 degrees (0 = right, 90 = up, 180 = left)
  power: number; // 10..100
  slopeAngle: number; // radians, clamped [-0.58, 0.58]
  recoil: number; // 0..1 visual cannon recoil
  moveAnim: number; // step counter for tread/suspension bounce
  moveTimer: number; // active movement animation timer
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  parachutes: number;
  jumpJets: number;
  fuel: number;
  credits: number;
  alive: boolean;
  falling: boolean;
  jumping: boolean;
  ammo: Record<WeaponId, number>;
  selectedWeapon: WeaponId;
  score: number;
  roundsWon: number;
  damageDealt: number;
  shotsFired: number;
  shotsHit: number;
  aiLastTargetId?: number;
  aiLastImpactX?: number;
  aiLastPower?: number;
  aiLastAngle?: number;
}

export interface TankWreck {
  x: number;
  y: number;
  vy: number;
  color: string;
  model: TankModelId;
  slopeAngle: number;
  facingLeft: boolean;
  smokeTimer: number;
}

export interface SupplyCrate {
  id: number;
  x: number;
  y: number;
  vy: number;
  falling: boolean;
  kind: 'weapon' | 'shield' | 'fuel' | 'jumpjet';
  weaponId?: WeaponId;
  label: string;
  bobPhase: number;
}

export interface Projectile {
  id: number;
  ownerId: number;
  weaponId: WeaponId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  hasSplit: boolean;
  bouncesLeft?: number;
  rolling?: boolean;
  rollDir?: -1 | 1;
  rollSpeed?: number;
  rollDist?: number;
  burrowing?: boolean;
  burrowLeft?: number;
  isNapalmDrop?: boolean;
  trail: Array<{ x: number; y: number }>;
}

export interface FireZone {
  x: number;
  y: number;
  radius: number;
  turnsLeft: number;
  ownerId: number;
  flickerPhase: number;
}

export interface LaserBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  age: number;
  duration: number;
}

export interface DelayedNuke {
  x: number;
  y: number;
  ownerId: number;
  weaponId: 'nuke' | 'tactical_nuke';
  age: number;
  duration: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  glow?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export type TurnPhase =
  | 'aiming'
  | 'ai_thinking'
  | 'firing'
  | 'settling'
  | 'round_over';

export type CameraMode = 'auto' | 'overview';
